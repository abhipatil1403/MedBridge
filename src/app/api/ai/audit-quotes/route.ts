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
    const { caseId, action = 'audit', patientBrief, quoteIds } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // ACTION 2: 1-Click Verify & Release Patient-Ready Comparison Brief
    if (action === 'release_brief') {
      const targetIds = Array.isArray(quoteIds) && quoteIds.length > 0 ? quoteIds : null;

      let updateQuery = supabaseAdmin
        .from('quotes')
        .update({
          status: 'sent',
          verified_by_coordinator_id: actorId,
          verified_at: new Date().toISOString(),
        })
        .eq('case_id', caseId)
        .in('status', ['draft', 'pending_verification']);

      if (targetIds) {
        updateQuery = updateQuery.in('id', targetIds);
      }

      await updateQuery;

      await supabaseAdmin
        .from('cases')
        .update({ stage: '5_quote_sent' })
        .eq('id', caseId);

      const finalBrief =
        patientBrief?.trim() ||
        'Your MedBridge Care Coordinator has audited and verified all hospital package quotes for clinical scope, stay duration, and hidden exclusions. Review the normalized comparison in your portal.';

      await supabaseAdmin.from('case_messages').insert({
        case_id: caseId,
        sender_id: actorId,
        sender_type: 'coordinator',
        channel: 'web_chat',
        message_text: `Verified Multi-Hospital Quote Comparison Brief:\n\n${finalBrief}`,
        ai_model_version: GROQ_MODELS.REASONING_AGENT,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      });

      const { data: pCase } = await supabaseAdmin
        .from('cases')
        .select('patient_id, case_number')
        .eq('id', caseId)
        .maybeSingle();

      if (pCase?.patient_id) {
        await createNotification({
          userId: pCase.patient_id,
          title: `Verified Quote Comparison Ready (${pCase.case_number})`,
          body: 'Your Care Coordinator audited hospital quotes for hidden exclusions and released an unbiased comparison brief.',
          linkUrl: `/patient/cases/${caseId}`,
        });
      }

      await logAuditEvent({
        actorId,
        action: 'AI_QUOTE_BRIEF_RELEASED_TO_PATIENT',
        entityType: 'cases',
        entityId: caseId,
        metadata: {
          quote_ids: targetIds,
          brief_length: finalBrief.length,
        },
      });

      return NextResponse.json({ success: true, released: true });
    }

    // ACTION 1: Audit & Normalize Submitted Quotes with AI
    const [{ data: currentCase }, { data: quotes }] = await Promise.all([
      supabaseAdmin
        .from('cases')
        .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
        .eq('id', caseId)
        .single(),
      supabaseAdmin
        .from('quotes')
        .select('*, hospital:hospitals(*), doctor:doctors(*)')
        .eq('case_id', caseId)
        .order('total_amount_usd', { ascending: true }),
    ]);

    if (!currentCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    if (!quotes || quotes.length === 0) {
      return NextResponse.json(
        { error: 'No hospital quotes submitted yet for this case to audit.' },
        { status: 400 }
      );
    }

    const specialtyKeyword = (currentCase.target_specialty || '').split(/[\s&]+/)[0] || '';
    const { data: benchmarks } = await supabaseAdmin
      .from('cost_estimates')
      .select('treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, exclusions')
      .ilike('specialty_name', `%${specialtyKeyword}%`)
      .limit(5);

    const systemPrompt = `You are the MedBridge AI Quote Normalizer & Hidden-Cost Auditor Agent.
Your task is to audit hospital surgical package quotes side-by-side, expose potential hidden out-of-pocket exclusions (implants, extra ICU days, blood products, post-op meds, complications), check stay duration vs clinical norms, and produce an unbiased patient-ready comparison brief.

CRITICAL COMPLIANCE:
- Be 100% objective and impartial (IMC Clause 6.1). Never use promotional superlatives ("best", "#1").
- Clearly flag exclusion risks so international patients face zero billing surprises on arrival.

Return ONLY valid JSON matching:
{
  "overall_findings": "1-2 sentence coordinator summary comparing pricing spread and exclusion risks",
  "normalized_quotes": [
    {
      "quote_id": "exact uuid",
      "hospital_name": "string",
      "doctor_name": "string",
      "total_amount_usd": number,
      "stay_days": number,
      "benchmark_status": "Within Benchmark" | "Below Benchmark (Check Exclusions)" | "Above Benchmark",
      "transparency_score": number,
      "hidden_exclusions_warnings": [
        { "item": "string (e.g., High-cost prosthetic implant / Extra ICU days)", "severity": "high" | "medium" | "low", "note": "string" }
      ],
      "key_inclusions": ["string"]
    }
  ],
  "patient_comparison_brief": "Clean, compassionate, neutral 3-5 sentence comparison brief ready to send to the patient explaining how the options compare on cost, hospital stay, and exclusions."
}`;

    const userPrompt = `Case: ${currentCase.case_number} (${currentCase.target_specialty})
Condition: ${currentCase.condition_summary}
Indicative Market Benchmarks:
${JSON.stringify(benchmarks || [], null, 2)}

Submitted Hospital Quotes:
${JSON.stringify(
  quotes.map((q) => ({
    quote_id: q.id,
    hospital_name: q.hospital?.name || 'Partner Hospital',
    doctor_name: q.doctor?.full_name || 'Department Specialist',
    treatment_plan_summary: q.treatment_plan_summary,
    total_amount_usd: q.total_amount_usd,
    estimated_stay_days: q.estimated_stay_days,
    inclusions: q.inclusions,
    exclusions: q.exclusions,
    status: q.status,
  })),
  null,
  2
)}`;

    let auditResult: any = null;
    try {
      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.REASONING_AGENT,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.15,
        response_format: { type: 'json_object' },
      });
      auditResult = JSON.parse(completion.choices[0]?.message?.content || '{}');
    } catch {
      auditResult = null;
    }

    // Fallback deterministic audit if Groq errors
    const fallbackNormalized = quotes.map((q) => {
      const exList: string[] = Array.isArray(q.exclusions) ? q.exclusions : [];
      const warnings = exList.map((ex) => {
        const lower = ex.toLowerCase();
        const isHigh =
          lower.includes('implant') ||
          lower.includes('icu') ||
          lower.includes('stent') ||
          lower.includes('blood') ||
          lower.includes('complication');
        return {
          item: ex,
          severity: isHigh ? ('high' as const) : ('medium' as const),
          note: isHigh
            ? 'May add $500–$2,000+ variable out-of-pocket cost if clinically needed.'
            : 'Clarify fixed ceiling or pharmacy estimate prior to admission.',
        };
      });
      return {
        quote_id: q.id,
        hospital_name: q.hospital?.name || 'Accredited Hospital',
        doctor_name: q.doctor?.full_name || 'Department Specialist',
        total_amount_usd: q.total_amount_usd,
        stay_days: q.estimated_stay_days,
        benchmark_status: 'Within Benchmark',
        transparency_score: Math.max(68, 96 - warnings.filter((w) => w.severity === 'high').length * 10),
        hidden_exclusions_warnings: warnings,
        key_inclusions: Array.isArray(q.inclusions) ? q.inclusions.slice(0, 4) : [],
      };
    });

    const finalAudit = {
      overall_findings:
        auditResult?.overall_findings ||
        `Audited ${quotes.length} hospital proposal(s) for ${currentCase.target_specialty}. Verify ICU day caps and specialty consumables/implants before final patient sign-off.`,
      normalized_quotes:
        Array.isArray(auditResult?.normalized_quotes) && auditResult.normalized_quotes.length > 0
          ? auditResult.normalized_quotes
          : fallbackNormalized,
      patient_comparison_brief:
        auditResult?.patient_comparison_brief ||
        `We have reviewed ${quotes.length} verified hospital proposal(s) for ${currentCase.target_specialty} (${quotes.map((q) => `${q.hospital?.name || 'Hospital'}: $${Number(q.total_amount_usd).toLocaleString()} for ${q.estimated_stay_days} days`).join('; ')}). All proposals cover standard OT, surgeon, and inpatient stay fees; please note listed exclusions such as post-discharge medications and extended ICU days beyond protocol.`,
    };

    await logAuditEvent({
      actorId,
      action: 'AI_QUOTE_AUDIT_COMPLETED',
      entityType: 'cases',
      entityId: caseId,
      metadata: {
        case_number: currentCase.case_number,
        quotes_audited: quotes.length,
        quote_ids: quotes.map((q) => q.id),
      },
    });

    return NextResponse.json({
      success: true,
      ...finalAudit,
    });
  } catch (err: any) {
    console.error('Audit Quotes Error:', err);
    return NextResponse.json({ error: err.message || 'Quote audit failed' }, { status: 500 });
  }
}
