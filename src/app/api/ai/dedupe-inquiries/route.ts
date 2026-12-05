import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function handlePOST(req: NextRequest) {
  try {
    const { phone, email, patient_name, condition_summary, current_case_id } =
      await req.json();

    // Query active cases with patient profile
    const { data: existingCases } = await supabaseAdmin
      .from("cases")
      .select(
        "id, case_number, stage, condition_summary, target_specialty, created_at, patient:user_profiles!cases_patient_id_fkey(full_name, email, phone, country)",
      )
      .neq("stage", "10_closed")
      .limit(10);

    if (!existingCases || existingCases.length === 0) {
      return NextResponse.json({
        is_duplicate: false,
        confidence_score: 0,
        matching_cases: [],
        recommendation: "No duplicate cases detected in active pipeline.",
      });
    }

    const candidateSummary = existingCases.map((c) => ({
      case_id: c.id,
      case_number: c.case_number,
      stage: c.stage,
      patient_name: (c.patient as any)?.full_name || "Unknown",
      email: (c.patient as any)?.email || "",
      phone: (c.patient as any)?.phone || "",
      country: (c.patient as any)?.country || "",
      condition: c.condition_summary,
      created_at: c.created_at,
    }));

    const systemPrompt = `You are the MedBridge Deduplication & Duplicate Inquiry Detection Agent (PRD CASE-7).
Your role is to detect whether a newly submitted medical inquiry belongs to the same patient who already has an open case in our pipeline (e.g. submitted simultaneously via web chatbot, quote form, and WhatsApp).

Return ONLY a valid JSON object matching:
{
  "is_duplicate": boolean,
  "confidence_score": number (0 to 100),
  "matched_case_numbers": ["string"],
  "matched_case_ids": ["string"],
  "match_rationale": "Clear 1-2 sentence explanation of why this is or is not the same patient/condition",
  "recommended_action": "MERGE_INTO_EXISTING" | "KEEP_SEPARATE" | "FLAG_FOR_COORDINATOR_REVIEW"
}

Do not include any markdown backticks or commentary outside the JSON object.`;

    const userPrompt = `New Inquiry Details:
- Name: ${patient_name || "Not provided"}
- Email: ${email || "Not provided"}
- Phone: ${phone || "Not provided"}
- Condition: ${condition_summary || "Not provided"}
- Current Case ID: ${current_case_id || "new"}

Existing Active Cases in Pipeline:
${JSON.stringify(candidateSummary, null, 2)}`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.FAST_COPILOT,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const responseText = completion.choices[0]?.message?.content || "{}";
    let result: any = {};
    try {
      result = JSON.parse(responseText);
    } catch {
      result = {
        is_duplicate: false,
        confidence_score: 10,
        matched_case_numbers: [],
        matched_case_ids: [],
        match_rationale: "No strong duplicate match identified.",
        recommended_action: "KEEP_SEPARATE",
      };
    }

    return NextResponse.json({
      success: true,
      ...result,
      analyzed_cases_count: existingCases.length,
    });
  } catch (error: any) {
    console.error("Dedupe Inquiries Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to scan for duplicate inquiries" },
      { status: 500 },
    );
  }
}

export const POST = withAiSession(handlePOST);
