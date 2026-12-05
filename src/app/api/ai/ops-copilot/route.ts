import { withAiSession } from "@/lib/ai-session-gate";
import {
  requireRole,
  resolveInquiryPatient,
  workflowRpc,
} from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function handlePOST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const { rawNotes, createCase, patientName, patientEmail, patientPhone } =
      await req.json();

    if (!rawNotes || typeof rawNotes !== "string") {
      return NextResponse.json(
        { error: "rawNotes string is required" },
        { status: 400 },
      );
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
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Coordinator Raw Call Notes:\n"""\n${rawNotes}\n"""`,
        },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const durationMs = Date.now() - startTime;
    const responseText = completion.choices[0]?.message?.content || "{}";
    let brief: any = {};
    try {
      brief = JSON.parse(responseText);
    } catch (e) {
      brief = {
        condition_summary: rawNotes,
        target_specialty: "General Medicine",
      };
    }

    // Grounding: find matching hospitals and doctors in Supabase
    const { data: matchedHospitals } = await supabaseAdmin
      .from("hospitals")
      .select("id, name, city, accreditations, public_rating")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .ilike("city", `%${brief.preferred_city || "Delhi"}%`)
      .limit(3);

    const { data: matchedDoctors } = await supabaseAdmin
      .from("doctors")
      .select(
        "id, full_name, specialty, hospital_affiliation_name, teleconsult_fee_usd",
      )
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .ilike("specialty", `%${brief.target_specialty || "Cardiology"}%`)
      .limit(3);

    brief.matched_hospitals = matchedHospitals || [];
    brief.matched_doctors = matchedDoctors || [];
    brief.processing_time_ms = durationMs;

    if (createCase) {
      const patient = await resolveInquiryPatient({
        name: patientName || brief.patient_name,
        email: patientEmail,
        phone: patientPhone,
        country: brief.country,
      });
      const c = await workflowRpc("mb_workflow", {
        p_action: "inquiry",
        p_actor: patient.id,
        p_payload: {
          patientProfile: patient.profile,
          summary: brief.condition_summary || rawNotes,
          specialty: brief.target_specialty || "General Medicine",
          city: brief.preferred_city || "Delhi",
          tier: "Assisted",
        },
      });
      if (matchedHospitals?.length)
        await workflowRpc("mb_workflow", {
          p_action: "dispatch_many",
          p_actor: actor.id,
          p_payload: {
            caseId: c.id,
            requests: matchedHospitals.map((h) => ({
              hospitalId: h.id,
              notes: c.condition_summary,
            })),
          },
        });
      brief.created_case = c;
    }

    return NextResponse.json({ success: true, brief });
  } catch (error: any) {
    console.error("Ops Copilot Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to synthesize notes" },
      { status: 500 },
    );
  }
}

export const POST = withAiSession(handlePOST);
