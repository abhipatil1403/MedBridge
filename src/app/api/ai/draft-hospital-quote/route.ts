import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
async function handlePOST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]),
      b = await req.json();
    if (!b.rfqId)
      return NextResponse.json(
        { error: "Choose an incoming hospital request." },
        { status: 400 },
      );
    const request = await db
      .from("quote_requests")
      .select(
        "id,case_id,hospital_id,preferred_doctor_id,clinical_notes_for_hospital",
      )
      .eq("id", b.rfqId)
      .maybeSingle();
    if (request.error || !request.data)
      return NextResponse.json(
        { error: "Hospital request unavailable." },
        { status: 404 },
      );
    const r = request.data;
    if (
      actor.role !== "admin" &&
      actor.affiliated_hospital_id !== r.hospital_id
    )
      return NextResponse.json(
        { error: "Hospital access required." },
        { status: 403 },
      );
    if (
      (b.caseId && b.caseId !== r.case_id) ||
      (b.hospitalId && b.hospitalId !== r.hospital_id)
    )
      return NextResponse.json(
        { error: "Request details do not match." },
        { status: 400 },
      );
    const [caseResult, packages, doctors] = await Promise.all([
      db
        .from("cases")
        .select("id,target_specialty,condition_summary")
        .eq("id", r.case_id)
        .single(),
      db
        .from("cost_estimates")
        .select(
          "treatment_name,specialty_name,min_cost_usd,max_cost_usd,hospital_stay_days,inclusions,exclusions",
        )
        .eq("hospital_id", r.hospital_id)
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED"),
      db
        .from("doctors")
        .select("id,specialty,full_name")
        .eq("primary_hospital_id", r.hospital_id)
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed"),
    ]);
    if (caseResult.error || packages.error || doctors.error)
      throw Error("Hospital catalogue unavailable.");
    const current = caseResult.data,
      word = (current.target_specialty || "")
        .toLowerCase()
        .split(/[ &]+/)
        .filter((w: string) => w.length > 3);
    const matches = (value: string) =>
      word.some((w: string) => value.toLowerCase().includes(w));
    const pkg = (packages.data || []).find((p) =>
      matches(p.treatment_name + " " + p.specialty_name),
    );
    const doctor =
      (doctors.data || []).find((d) => d.id === r.preferred_doctor_id) ||
      (doctors.data || []).find((d) => matches(d.specialty));
    const draft = {
      doctor_id: doctor?.id || "",
      treatment_plan_summary: pkg?.treatment_name || current.target_specialty,
      total_amount_usd: pkg?.min_cost_usd ?? null,
      estimated_stay_days: pkg?.hospital_stay_days ?? null,
      icu_days: null,
      inclusions: pkg?.inclusions || [],
      exclusions: pkg?.exclusions || [],
      match_rationale: pkg
        ? "Prepared from this hospital's published catalogue. Confirm the final price, stay and exclusions before submitting."
        : "No matching package is published for this hospital. Enter the approved amount, stay, inclusions and exclusions before submitting.",
    };
    return NextResponse.json({ success: true, draft, saved: false });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error ? e.message : "The draft could not be prepared.",
      },
      { status: 400 },
    );
  }
}

export const POST = withAiSession(handlePOST);
