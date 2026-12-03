import { NextRequest, NextResponse } from 'next/server';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const { rawNotes, createCase } = await req.json();

    if (!rawNotes || typeof rawNotes !== 'string') {
      return NextResponse.json({ error: 'rawNotes string is required' }, { status: 400 });
    }

    const startTime = Date.now();

    const systemPrompt = `You are the MedBridge Operations Phone Copilot for international patient coordinators.
Your job is to parse unstructured, rapid phone call notes into a structured medical intake brief.

Return ONLY a valid JSON object matching this schema:
{
  "patient_name": "string or Amara Al-Mansoor",
  "country": "string (e.g. UAE, Oman, Kenya, UK, Bangladesh, Nigeria)",
  "language": "string (e.g. Arabic, English, Swahili)",
  "condition_summary": "detailed clinical summary of symptoms, prior scans, surgery needed",
  "target_specialty": "one of: Cardiology, Orthopedics, Neurology, Oncology, Organ Transplants, Fertility, Urology, Bariatrics, General Medicine",
  "urgency_level": "routine or urgent",
  "budget_min_usd": number,
  "budget_max_usd": number,
  "preferred_city": "Delhi, Mumbai, Chennai, Bangalore, or Gurgaon",
  "suggested_action": "recommended next operational step for coordinator"
}

Do not include any markdown backticks or extra text outside the JSON object.`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.FAST_COPILOT,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Coordinator Raw Call Notes:\n"""\n${rawNotes}\n"""` },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const durationMs = Date.now() - startTime;
    const responseText = completion.choices[0]?.message?.content || '{}';
    let brief: any = {};
    try {
      brief = JSON.parse(responseText);
    } catch (e) {
      brief = { condition_summary: rawNotes, target_specialty: 'General Medicine' };
    }

    // Grounding: find matching hospitals and doctors in Supabase
    const { data: matchedHospitals } = await supabaseAdmin
      .from('hospitals')
      .select('id, name, city, accreditations, public_rating')
      .ilike('city', `%${brief.preferred_city || 'Delhi'}%`)
      .limit(3);

    const { data: matchedDoctors } = await supabaseAdmin
      .from('doctors')
      .select('id, full_name, specialty, hospital_affiliation_name, teleconsult_fee_usd')
      .ilike('specialty', `%${brief.target_specialty || 'Cardiology'}%`)
      .limit(3);

    brief.matched_hospitals = matchedHospitals || [];
    brief.matched_doctors = matchedDoctors || [];
    brief.processing_time_ms = durationMs;

    // Optional direct pipeline case creation
    if (createCase) {
      const { data: coordinatorProfile } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'coordinator')
        .limit(1)
        .single();

      const { data: patientProfile } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'patient')
        .limit(1)
        .single();

      const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const { data: newCase, error: caseErr } = await supabaseAdmin
        .from('cases')
        .insert({
          case_number: caseNumber,
          patient_id: patientProfile?.id || '00000000-0000-0000-0000-000000000000',
          assigned_coordinator_id: coordinatorProfile?.id || null,
          stage: '1_new_inquiry',
          tier: 'Concierge',
          entry_channel: 'phone_copilot',
          condition_summary: brief.condition_summary || rawNotes,
          target_specialty: brief.target_specialty || 'General',
          preferred_cities: [brief.preferred_city || 'Delhi'],
          preferred_language: brief.language || 'English',
          budget_min_usd: brief.budget_min_usd || 4000,
          budget_max_usd: brief.budget_max_usd || 8000,
          urgency_level: brief.urgency_level || 'routine',
          shortlisted_hospital_ids: (matchedHospitals || []).map((h) => h.id),
          shortlisted_doctor_ids: (matchedDoctors || []).map((d) => d.id),
          visa_invitation_status: 'not_requested',
          emergency_flagged: false,
        })
        .select('id, case_number')
        .single();

      if (!caseErr && newCase) {
        brief.created_case = newCase;
      }
    }

    return NextResponse.json({ success: true, brief });
  } catch (error: any) {
    console.error('Ops Copilot Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to synthesize notes' }, { status: 500 });
  }
}
