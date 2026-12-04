import { requireRole, workflowRpc } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { logAuditEvent } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const body = await req.json();
    const { rfqId, caseId, hospitalId } = body;

    if (!caseId && !rfqId) {
      return NextResponse.json(
        { error: "caseId or rfqId is required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get("medbridge_user_id")?.value || null;

    let targetCaseId = caseId;
    let targetHospitalId = hospitalId;
    let preferredDoctorId: string | null = null;
    let coordinatorNotes = "";

    if (rfqId) {
      const { data: rfq } = await supabaseAdmin
        .from("quote_requests")
        .select("*")
        .eq("id", rfqId)
        .maybeSingle();
      if (rfq) {
        targetCaseId = targetCaseId || rfq.case_id;
        targetHospitalId = targetHospitalId || rfq.hospital_id;
        preferredDoctorId = rfq.preferred_doctor_id || null;
        coordinatorNotes = rfq.clinical_notes_for_hospital || "";
      }
    }

    if (
      actor.role !== "admin" &&
      actor.affiliated_hospital_id !== targetHospitalId
    )
      throw new Error("Unauthorized hospital");
    const [{ data: currentCase }, { data: hospital }] = await Promise.all([
      supabaseAdmin
        .from("cases")
        .select("*, patient:user_profiles!cases_patient_id_fkey(*)")
        .eq("id", targetCaseId)
        .maybeSingle(),
      targetHospitalId
        ? supabaseAdmin
            .from("hospitals")
            .select("*")
            .eq("is_active", true)
            .is("deleted_at", null)
            .neq("compliance", "BLOCKED")
            .neq("verification", "Disputed")
            .eq("id", targetHospitalId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (!currentCase) {
      return NextResponse.json({ error: "Case not found" }, { status: 404 });
    }

    // Fetch hospital's surgical cost_estimates packages (excluding low-cost video consults) + fallback specialty packages
    let { data: hospitalPackages } = await supabaseAdmin
      .from("cost_estimates")
      .select("*")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .eq("hospital_id", targetHospitalId)
      .not("treatment_name", "ilike", "%Video Consultation%")
      .gte("min_cost_usd", 300)
      .limit(20);

    const specWord =
      (currentCase.target_specialty || "").split(/[\s&]+/)[0] || "";
    const hasExactSpecMatch = (hospitalPackages || []).some(
      (p) =>
        specWord &&
        (p.specialty_name?.toLowerCase().includes(specWord.toLowerCase()) ||
          p.treatment_name?.toLowerCase().includes(specWord.toLowerCase())),
    );

    if (
      !hospitalPackages ||
      hospitalPackages.length === 0 ||
      !hasExactSpecMatch
    ) {
      const { data: specialtyPackages } = await supabaseAdmin
        .from("cost_estimates")
        .select("*")
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .not("treatment_name", "ilike", "%Video Consultation%")
        .gte("min_cost_usd", 300)
        .or(
          `specialty_name.ilike.%${specWord}%,treatment_name.ilike.%${specWord}%`,
        )
        .limit(10);
      hospitalPackages = [
        ...(specialtyPackages || []),
        ...(hospitalPackages || []),
      ];
    }

    // Fetch hospital's doctors roster
    const hospFirstWord = hospital?.name ? hospital.name.split(" ")[0] : "";
    const { data: rosterDoctors } = await supabaseAdmin
      .from("doctors")
      .select(
        "id, full_name, specialty, sub_specialty, qualifications, years_of_experience, primary_hospital_id, hospital_affiliation_name",
      )
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .or(
        hospFirstWord
          ? `primary_hospital_id.eq.${targetHospitalId},hospital_affiliation_name.ilike.%${hospFirstWord}%`
          : `primary_hospital_id.eq.${targetHospitalId}`,
      )
      .limit(25);

    const doctorsList = rosterDoctors || [];
    const matchedDocFallback =
      doctorsList.find((d) => d.id === preferredDoctorId) ||
      doctorsList.find(
        (d) =>
          specWord &&
          d.specialty?.toLowerCase().includes(specWord.toLowerCase()),
      ) ||
      doctorsList[0] ||
      null;

    const matchedPkgFallback =
      hospitalPackages.find(
        (p) =>
          specWord &&
          p.specialty_name?.toLowerCase().includes(specWord.toLowerCase()),
      ) ||
      hospitalPackages[0] ||
      null;

    const systemPrompt = `You are the MedBridge Hospital IPD AI Quote Auto-Drafter.
Match the patient's clinical condition and target specialty against this hospital's verified cost_estimates packages and specialist roster to pre-fill an accurate, itemized surgical quote for IPD Manager review.

Return ONLY valid JSON matching:
{
  "doctor_id": "exact uuid from the doctors roster (or empty string if none)",
  "treatment_plan_summary": "concise surgical procedure package title",
  "total_amount_usd": number,
  "estimated_stay_days": number,
  "icu_days": number,
  "inclusions": ["list of 5-7 explicit package inclusions"],
  "exclusions": ["list of 3-5 explicit exclusions to prevent billing surprises"],
  "match_rationale": "1-2 sentence explanation of which hospital cost package and specialist were matched"
}`;

    const userPrompt = `Hospital: ${hospital?.name || "Partner Hospital"} (${hospital?.city || "India"})
Patient Condition: ${currentCase.condition_summary}
Target Specialty: ${currentCase.target_specialty}
Coordinator Notes: ${coordinatorNotes}
Patient Target Budget: $${currentCase.budget_min_usd || 4500} - $${currentCase.budget_max_usd || 8500}

Hospital Cost Packages (cost_estimates):
${JSON.stringify(
  hospitalPackages.map((p) => ({
    treatment_name: p.treatment_name,
    specialty_name: p.specialty_name,
    min_cost_usd: p.min_cost_usd,
    max_cost_usd: p.max_cost_usd,
    hospital_stay_days: p.hospital_stay_days,
    inclusions: p.inclusions,
    exclusions: p.exclusions,
  })),
  null,
  2,
)}

Hospital Specialists Roster:
${JSON.stringify(
  doctorsList.map((d) => ({
    id: d.id,
    full_name: d.full_name,
    specialty: d.specialty,
    sub_specialty: d.sub_specialty,
    years_of_experience: d.years_of_experience,
  })),
  null,
  2,
)}`;

    let aiDraft: any = null;
    try {
      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.REASONING_AGENT,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.15,
        response_format: { type: "json_object" },
      });
      aiDraft = JSON.parse(completion.choices[0]?.message?.content || "{}");
    } catch {
      aiDraft = null;
    }

    const baseAmount = matchedPkgFallback
      ? Math.round(
          ((matchedPkgFallback.min_cost_usd || 5000) +
            (matchedPkgFallback.max_cost_usd || 6800)) /
            2,
        )
      : currentCase.budget_max_usd || 5800;

    const draft = {
      doctor_id:
        aiDraft?.doctor_id &&
        doctorsList.some((d) => d.id === aiDraft.doctor_id)
          ? aiDraft.doctor_id
          : matchedDocFallback?.id || "",
      treatment_plan_summary:
        aiDraft?.treatment_plan_summary ||
        matchedPkgFallback?.treatment_name ||
        `${currentCase.target_specialty} Comprehensive Surgical Package`,
      total_amount_usd: Number(aiDraft?.total_amount_usd) || baseAmount,
      estimated_stay_days:
        Number(aiDraft?.estimated_stay_days) ||
        matchedPkgFallback?.hospital_stay_days ||
        7,
      icu_days: Number(aiDraft?.icu_days) || 2,
      inclusions:
        Array.isArray(aiDraft?.inclusions) && aiDraft.inclusions.length > 0
          ? aiDraft.inclusions
          : matchedPkgFallback?.inclusions || [
              "Modular OT Charges",
              "Lead Surgeon & Anesthetist Fee",
              "Private Suite Inpatient Room",
              "Routine Pre-op Lab & Radiology Workup",
              "Standard Surgical Consumables",
              "Complimentary Airport Transfers",
            ],
      exclusions:
        Array.isArray(aiDraft?.exclusions) && aiDraft.exclusions.length > 0
          ? aiDraft.exclusions
          : matchedPkgFallback?.exclusions || [
              "Additional ICU stay beyond package protocol",
              "Specialized blood products or custom imported implants",
              "Take-home outpatient pharmaceuticals",
            ],
      match_rationale:
        aiDraft?.match_rationale ||
        `Matched "${matchedPkgFallback?.treatment_name || currentCase.target_specialty}" benchmark with ${matchedDocFallback?.full_name || "department specialist"} from ${hospital?.name || "hospital"} roster.`,
    };

    if (!rfqId) throw new Error("An RFQ is required to save a quote draft");
    const savedQuote = await workflowRpc("mb_workflow", {
      p_action: "save_quote_draft",
      p_actor: actor.id,
      p_payload: {
        requestId: rfqId,
        doctorId: draft.doctor_id || null,
        summary: draft.treatment_plan_summary,
        amount: draft.total_amount_usd,
        stay: draft.estimated_stay_days,
        inclusions: draft.inclusions,
        exclusions: draft.exclusions,
        validUntil: new Date(Date.now() + 30 * 86400000)
          .toISOString()
          .slice(0, 10),
      },
    });
    await logAuditEvent({
      actorId,
      action: "AI_PROVIDER_QUOTE_DRAFTED",
      entityType: "quote_requests",
      entityId: rfqId || targetCaseId,
      metadata: {
        case_id: targetCaseId,
        hospital_id: targetHospitalId,
        matched_doctor_id: draft.doctor_id,
        drafted_amount_usd: draft.total_amount_usd,
      },
    });

    return NextResponse.json({ success: true, draft, quoteId: savedQuote.id });
  } catch (err: any) {
    console.error("Draft Hospital Quote Error:", err);
    return NextResponse.json(
      { error: err.message || "Auto-draft failed" },
      { status: 500 },
    );
  }
}
