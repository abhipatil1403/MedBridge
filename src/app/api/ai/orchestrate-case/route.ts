import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, action = 'synthesize', selectedRfqs } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // Fetch case & patient
    const { data: currentCase, error: caseErr } = await supabaseAdmin
      .from('cases')
      .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
      .eq('id', caseId)
      .single();

    if (caseErr || !currentCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    // ACTION 2: Human-in-the-Loop Gate Approval -> Dispatch all selected RFQs
    if (action === 'dispatch') {
      if (!Array.isArray(selectedRfqs) || selectedRfqs.length === 0) {
        return NextResponse.json({ error: 'selectedRfqs array is required for dispatch' }, { status: 400 });
      }

      const dispatched: any[] = [];
      const dispatchedHospitalIds: string[] = [];

      for (const item of selectedRfqs) {
        if (!item?.hospitalId) continue;

        const { data: qr, error: qrErr } = await supabaseAdmin
          .from('quote_requests')
          .upsert(
            {
              case_id: caseId,
              hospital_id: item.hospitalId,
              requested_by_coordinator_id: actorId,
              preferred_doctor_id: item.preferredDoctorId || null,
              clinical_notes_for_hospital:
                item.clinicalNotes?.trim() ||
                `Please evaluate patient records for ${currentCase.target_specialty} and provide itemized surgical package quote.`,
              status: 'pending_hospital',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'case_id,hospital_id' }
          )
          .select('*, hospital:hospitals(*), preferred_doctor:doctors(*)')
          .single();

        if (!qrErr && qr) {
          dispatched.push(qr);
          dispatchedHospitalIds.push(item.hospitalId);

          // Notify any hospital provider accounts linked to this hospital
          const { data: providers } = await supabaseAdmin
            .from('user_profiles')
            .select('id')
            .eq('affiliated_hospital_id', item.hospitalId);

          for (const p of providers || []) {
            await createNotification({
              userId: p.id,
              title: `New RFQ Dispatched: ${currentCase.case_number}`,
              body: `Coordinator dispatched a clinical RFQ for ${currentCase.target_specialty}. Review clinical notes and submit an itemized quote.`,
              linkUrl: '/provider',
            });
          }
        }
      }

      const mergedShortlist = Array.from(
        new Set([...(currentCase.shortlisted_hospital_ids || []), ...dispatchedHospitalIds])
      );

      await supabaseAdmin
        .from('cases')
        .update({
          stage: '4_quote_requested',
          shortlisted_hospital_ids: mergedShortlist,
        })
        .eq('id', caseId);

      await supabaseAdmin.from('case_messages').insert({
        case_id: caseId,
        sender_id: actorId,
        sender_type: 'coordinator',
        channel: 'web_chat',
        message_text: `Autonomous Case Orchestrator dispatched ${dispatched.length} clinical RFQs to accredited hospitals (${dispatched.map((d) => d.hospital?.name || 'Partner Hospital').join(', ')}). Awaiting itemized IPD quotes.`,
        ai_model_version: GROQ_MODELS.REASONING_AGENT,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      });

      await logAuditEvent({
        actorId,
        action: 'AI_CASE_ORCHESTRATOR_DISPATCHED',
        entityType: 'cases',
        entityId: caseId,
        metadata: {
          case_number: currentCase.case_number,
          dispatched_count: dispatched.length,
          hospital_ids: dispatchedHospitalIds,
          rfq_ids: dispatched.map((d) => d.id),
        },
      });

      return NextResponse.json({
        success: true,
        quoteRequests: dispatched,
        stage: '4_quote_requested',
      });
    }

    // ACTION 1: Synthesize Clinical Reports & Draft Top 3 Tailored Hospital RFQs
    const [{ data: documents }, { data: messages }, { data: existingRfqs }] = await Promise.all([
      supabaseAdmin
        .from('case_documents')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('case_messages')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false })
        .limit(8),
      supabaseAdmin
        .from('quote_requests')
        .select('hospital_id')
        .eq('case_id', caseId),
    ]);

    const preferredCity = (currentCase.preferred_cities?.[0] || 'Delhi').replace(' NCR', '');
    const specialtyKeyword = (currentCase.target_specialty || '').split(/[\s&]+/)[0] || '';

    // Find top accredited hospitals matching city & specialty
    let { data: candidateHospitals } = await supabaseAdmin
      .from('hospitals')
      .select('id, name, city, accreditations, bed_count, public_rating, summary')
      .ilike('city', `%${preferredCity}%`)
      .order('public_rating', { ascending: false })
      .limit(10);

    if (!candidateHospitals || candidateHospitals.length < 3) {
      const { data: fallbackHospitals } = await supabaseAdmin
        .from('hospitals')
        .select('id, name, city, accreditations, bed_count, public_rating, summary')
        .order('public_rating', { ascending: false })
        .limit(10);
      candidateHospitals = fallbackHospitals || [];
    }

    // Fetch cost estimates & doctors for grounding
    const hospIds = candidateHospitals.map((h) => h.id);
    const [{ data: costEstimates }, { data: candidateDoctors }] = await Promise.all([
      supabaseAdmin
        .from('cost_estimates')
        .select('hospital_id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days')
        .not('treatment_name', 'ilike', '%Video Consultation%')
        .gte('min_cost_usd', 300)
        .in('hospital_id', hospIds),
      supabaseAdmin
        .from('doctors')
        .select('id, full_name, specialty, primary_hospital_id, hospital_affiliation_name, years_of_experience')
        .limit(40),
    ]);

    // Score & pick top 3 hospitals (preferring not already requested if possible, and matching budget/specialty)
    const alreadyRequestedSet = new Set((existingRfqs || []).map((r) => r.hospital_id));
    const sortedHospitals = [...candidateHospitals].sort((a, b) => {
      const aNew = alreadyRequestedSet.has(a.id) ? 0 : 1;
      const bNew = alreadyRequestedSet.has(b.id) ? 0 : 1;
      if (aNew !== bNew) return bNew - aNew;
      const aEst = (costEstimates || []).some(
        (c) => c.hospital_id === a.id && (!specialtyKeyword || c.specialty_name?.toLowerCase().includes(specialtyKeyword.toLowerCase()))
      )
        ? 1
        : 0;
      const bEst = (costEstimates || []).some(
        (c) => c.hospital_id === b.id && (!specialtyKeyword || c.specialty_name?.toLowerCase().includes(specialtyKeyword.toLowerCase()))
      )
        ? 1
        : 0;
      return bEst - aEst || (b.public_rating || 0) - (a.public_rating || 0);
    });

    const top3 = sortedHospitals.slice(0, 3).map((h) => {
      const est =
        (costEstimates || []).find(
          (c) => c.hospital_id === h.id && specialtyKeyword && c.specialty_name?.toLowerCase().includes(specialtyKeyword.toLowerCase())
        ) || (costEstimates || []).find((c) => c.hospital_id === h.id);

      const doc = (candidateDoctors || []).find(
        (d) =>
          (d.primary_hospital_id === h.id ||
            (d.hospital_affiliation_name && h.name && d.hospital_affiliation_name.toLowerCase().includes(h.name.split(' ')[0].toLowerCase()))) &&
          (!specialtyKeyword || d.specialty?.toLowerCase().includes(specialtyKeyword.toLowerCase()))
      );

      return {
        hospital: h,
        estimate: est || null,
        doctor: doc || null,
      };
    });

    const docContext =
      documents && documents.length > 0
        ? documents.map((d) => `- ${d.file_name} (${d.doc_category})`).join('\n')
        : 'No diagnostic files uploaded in vault yet; rely on intake notes.';

    const msgContext =
      messages && messages.length > 0
        ? messages.map((m) => `[${m.sender_type}]: ${m.message_text}`).join('\n')
        : '';

    const systemPrompt = `You are the MedBridge Autonomous Case Orchestrator Agent.
Analyze the patient's intake summary, uploaded document list, and recent messages, then draft tailored clinical RFQ briefs for each of the 3 matched JCI/NABH accredited hospitals.

Return ONLY valid JSON matching this schema:
{
  "clinical_synthesis": "concise 2-3 sentence clinical and logistical synthesis for the coordinator",
  "recommended_procedure": "specific surgical/diagnostic procedure name",
  "missing_records": ["list of critical clinical or visa prerequisites missing or needing verification"],
  "rfq_drafts": [
    {
      "hospital_id": "exact uuid from input",
      "tailored_clinical_brief": "3-4 sentence formal clinical RFQ brief addressed to that hospital's International Patient Desk requesting itemized package quote, ICU/ward days, and consultant confirmation"
    }
  ]
}`;

    const userPrompt = `Case: ${currentCase.case_number}
Patient: ${(currentCase.patient as any)?.full_name || 'International Patient'} (${currentCase.passport_country || 'International'})
Specialty: ${currentCase.target_specialty}
Condition Summary: ${currentCase.condition_summary}
Budget Window: $${currentCase.budget_min_usd || 4500} - $${currentCase.budget_max_usd || 8500} USD
Preferred City: ${currentCase.preferred_cities?.join(', ') || 'Delhi'}
Preferred Language: ${currentCase.preferred_language || 'English'}

Uploaded Vault Documents:
${docContext}

Recent Timeline Notes:
${msgContext}

Top 3 Matched Hospitals:
${JSON.stringify(
  top3.map((item) => ({
    hospital_id: item.hospital.id,
    name: item.hospital.name,
    city: item.hospital.city,
    accreditations: item.hospital.accreditations,
    matched_package: item.estimate?.treatment_name || currentCase.target_specialty,
    indicative_range_usd: item.estimate ? `$${item.estimate.min_cost_usd}-$${item.estimate.max_cost_usd}` : 'Standard benchmark',
    suggested_specialist: item.doctor ? `${item.doctor.full_name} (${item.doctor.specialty})` : 'Head of Department',
  })),
  null,
  2
)}`;

    let aiResult: any = null;
    try {
      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.REASONING_AGENT,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });
      aiResult = JSON.parse(completion.choices[0]?.message?.content || '{}');
    } catch {
      aiResult = null;
    }

    const draftsMap = new Map<string, string>();
    for (const d of aiResult?.rfq_drafts || []) {
      if (d?.hospital_id && d?.tailored_clinical_brief) {
        draftsMap.set(d.hospital_id, d.tailored_clinical_brief);
      }
    }

    const stagedRfqs = top3.map((item) => ({
      hospitalId: item.hospital.id,
      hospitalName: item.hospital.name,
      city: item.hospital.city,
      accreditations: item.hospital.accreditations || ['NABH'],
      publicRating: item.hospital.public_rating || 4.8,
      preferredDoctorId: item.doctor?.id || null,
      preferredDoctorName: item.doctor?.full_name || null,
      matchedPackage: item.estimate?.treatment_name || `${currentCase.target_specialty} Package`,
      minCostUsd: item.estimate?.min_cost_usd || currentCase.budget_min_usd || 4500,
      maxCostUsd: item.estimate?.max_cost_usd || currentCase.budget_max_usd || 8000,
      clinicalNotes:
        draftsMap.get(item.hospital.id) ||
        `Clinical RFQ for ${currentCase.case_number} (${currentCase.target_specialty}): ${currentCase.condition_summary}. Requesting itemized all-inclusive international package, attending consultant confirmation (${item.doctor?.full_name || 'Senior Consultant'}), estimated ICU & inpatient days, and explicit exclusion list.`,
    }));

    const synthesis =
      aiResult?.clinical_synthesis ||
      `Patient presents for ${currentCase.target_specialty} evaluation (${currentCase.condition_summary}). ${documents?.length || 0} vault record(s) reviewed. Matched top 3 ${preferredCity} accredited hospitals within $${currentCase.budget_min_usd || 4500}–$${currentCase.budget_max_usd || 8500} target range.`;

    const missingRecords =
      Array.isArray(aiResult?.missing_records) && aiResult.missing_records.length > 0
        ? aiResult.missing_records
        : [
            documents?.length ? 'Verify DICOM/imaging scan dates (<90 days)' : 'Upload recent diagnostic imaging / lab reports',
            'Confirm patient & attendant passport validity (>6 months) for e-Medical Visa',
          ];

    await logAuditEvent({
      actorId,
      action: 'AI_CASE_ORCHESTRATOR_SYNTHESIZED',
      entityType: 'cases',
      entityId: caseId,
      metadata: {
        case_number: currentCase.case_number,
        documents_analyzed: documents?.length || 0,
        matched_hospital_ids: stagedRfqs.map((r) => r.hospitalId),
      },
    });

    return NextResponse.json({
      success: true,
      clinical_synthesis: synthesis,
      recommended_procedure: aiResult?.recommended_procedure || `${currentCase.target_specialty} Consultation & Surgery`,
      missing_records: missingRecords,
      documents_count: documents?.length || 0,
      staged_rfqs: stagedRfqs,
    });
  } catch (err: any) {
    console.error('Orchestrate Case Error:', err);
    return NextResponse.json({ error: err.message || 'Orchestration failed' }, { status: 500 });
  }
}
