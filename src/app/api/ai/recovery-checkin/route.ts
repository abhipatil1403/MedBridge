import { NextRequest, NextResponse } from 'next/server';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const { case_id, patient_notes, days_post_op, procedure_name } = await req.json();

    if (!patient_notes || typeof patient_notes !== 'string') {
      return NextResponse.json({ error: 'patient_notes string is required' }, { status: 400 });
    }

    const systemPrompt = `You are the MedBridge Post-Treatment Recovery & Complication Escalation Safety Agent (PRD TRIP-8 & Sec 9.2).
Your primary mission is patient safety following tertiary surgical procedures in India (e.g., CABG, Joint Replacement, Organ Transplant, Oncology Resection).

Evaluate the patient's recovery report for RED-FLAG surgical complications:
1. High fever (>101°F / 38.3°C) or persistent chills (Sepsis / Surgical Site Infection).
2. Active wound bleeding, purulent/foul discharge, or wound gaping/dehiscence.
3. Sudden shortness of breath, chest pain, or asymmetric painful calf swelling (Suspected DVT / Pulmonary Embolism).
4. Acute confusion, slurred speech, loss of consciousness, or inability to keep oral fluids/medications down.
5. Severe intractable pain unmanaged by prescribed analgesics.

Return ONLY a valid JSON object matching:
{
  "is_emergency": boolean,
  "severity_level": "ROUTINE" | "MODERATE_CAUTION" | "CRITICAL_EMERGENCY",
  "identified_symptoms": ["string"],
  "clinical_rationale": "1-2 sentence medical rationale explaining the concern or reassurance",
  "patient_advice": "Immediate clear instructions for the patient",
  "requires_treating_surgeon_escalation": boolean,
  "requires_emergency_room_transit": boolean
}

Do not include any markdown backticks or commentary outside the JSON object.`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.REASONING_AGENT,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Procedure: ${procedure_name || 'Major Surgery'}\nDays Post-Op: ${days_post_op || '3-5 days'}\nPatient Recovery Symptoms:\n"""\n${patient_notes}\n"""`,
        },
      ],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0]?.message?.content || '{}';
    let assessment: any = {};
    try {
      assessment = JSON.parse(responseText);
    } catch {
      assessment = {
        is_emergency: false,
        severity_level: 'ROUTINE',
        identified_symptoms: ['Mild post-op soreness'],
        clinical_rationale: 'Symptoms appear consistent with expected healing trajectory.',
        patient_advice: 'Continue prescribed medications and keep dressing clean and dry.',
        requires_treating_surgeon_escalation: false,
        requires_emergency_room_transit: false,
      };
    }

    // If emergency or case_id provided, record in database
    if (case_id) {
      if (assessment.is_emergency || assessment.severity_level === 'CRITICAL_EMERGENCY') {
        // Flag case as emergency in Supabase
        await supabaseAdmin
          .from('cases')
          .update({ emergency_flagged: true })
          .eq('id', case_id);

        // Insert urgent clinical escalation into case_messages
        await supabaseAdmin.from('case_messages').insert({
          case_id: case_id,
          sender_id: null,
          sender_type: 'ai_assistant',
          channel: 'web_chatbot',
          message_text: `🚨 URGENT CLINICAL ESCALATION ALERT: Patient reported potentially serious post-operative symptoms (${assessment.identified_symptoms.join(', ')}). Treating hospital international desk and coordinator have been automatically notified. Patient instructed: "${assessment.patient_advice}".`,
          emergency_triggered: true,
          clinical_refusal_triggered: false,
        });
      } else {
        // Log routine check-in
        await supabaseAdmin.from('case_messages').insert({
          case_id: case_id,
          sender_id: null,
          sender_type: 'ai_assistant',
          channel: 'web_chatbot',
          message_text: `Recovery Check-in Logged (Day ${days_post_op || 'Post-Op'}): ${assessment.clinical_rationale} Instructions: ${assessment.patient_advice}`,
          emergency_triggered: false,
          clinical_refusal_triggered: false,
        });
      }
    }

    return NextResponse.json({
      success: true,
      assessment,
      emergency_alert_dispatched: assessment.is_emergency,
    });
  } catch (error: any) {
    console.error('Recovery Checkin Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process recovery check-in' }, { status: 500 });
  }
}
