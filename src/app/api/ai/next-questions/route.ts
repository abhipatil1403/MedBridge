import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";

async function handlePOST(req: NextRequest) {
  try {
    const { stage, condition_summary, target_specialty, current_notes } =
      await req.json();

    const systemPrompt = `You are the MedBridge Operations Stage-Aware Clinical Copilot (PRD OPSAI-3).
Your job is to provide international patient coordinators with 3 to 5 precise, stage-specific "Next-Best-Questions" during live calls or messaging triage.
Your output helps ensure all clinical, visa, and logistical prerequisites are collected without delay.

Current Stage Context:
- Stage 1 (1_new_inquiry) & Stage 2 (2_qualification): Focus on primary diagnosis, recent DICOM imaging dates, current mobility, diabetic/cardiac comorbidities, attendant passport validity (>6 months).
- Stage 3 (3_options_shared) & Stage 4 (4_quote_requested): Focus on hospital room preferences (Single Deluxe vs Twin Sharing), companion lodging, budget constraints, preferred city (Delhi NCR, Mumbai, Chennai, Bangalore).
- Stage 5 (5_quote_sent) & Stage 6 (6_booking_confirmed): Focus on quote inclusion sign-off, surgeon selection approval, travel date window, down-payment/deposit queries.
- Stage 7 (7_travel_planning): Focus on Indian e-Med visa approval status, flight number, airport terminal arrival time, wheelchair/ambulance tarmac requirements, dietary needs.
- Stage 8 (8_in_treatment): Focus on inpatient admission status, surgery completion time, ICU to room transition, attending coordinator visit.
- Stage 9 (9_post_treatment_followup): Focus on post-discharge recovery hotel stay, surgical wound status, fit-to-fly clearance certificate, take-home medication supply.
- Stage 10 (10_closed): Focus on home country arrival confirmation, local tele-followup schedule, patient satisfaction rating.

Return ONLY a valid JSON object matching:
{
  "stage": "${stage || "1_new_inquiry"}",
  "next_best_questions": [
    "string (question 1)",
    "string (question 2)",
    "string (question 3)",
    "string (question 4)"
  ],
  "missing_clinical_checklist": [
    "string (e.g. Recent coronary angiogram CD)",
    "string (e.g. Passport copy valid > 6 months)"
  ],
  "risk_alert": "string (brief note on any clinical, visa, or timing bottlenecks to flag)"
}

Do not include any markdown backticks or commentary outside the JSON object.`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.FAST_COPILOT,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Patient Condition: ${condition_summary || "Heart disease inquiry"}\nSpecialty: ${target_specialty || "Cardiology"}\nStage: ${stage || "1_new_inquiry"}\nCoordinator Current Notes: ${current_notes || "Patient inquiring from UAE for bypass surgery."}`,
        },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    });

    const responseText = completion.choices[0]?.message?.content || "{}";
    let result: any = {};
    try {
      result = JSON.parse(responseText);
    } catch {
      result = {
        stage: stage || "1_new_inquiry",
        next_best_questions: [
          "Do you have an angiography report or CD completed within the last 3 months?",
          "Does the patient require wheelchair assistance during flight boarding and airport transit?",
          "Are the patient and companion passports valid for at least 6 months for the Indian e-Medical Visa?",
        ],
        missing_clinical_checklist: [
          "Recent clinical reports / discharge summary",
          "Attendant passport copy",
        ],
        risk_alert:
          "Verify cardiac stability before scheduling commercial international flight.",
      };
    }

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("Next Questions Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate next questions" },
      { status: 500 },
    );
  }
}

export const POST = withAiSession(handlePOST);
