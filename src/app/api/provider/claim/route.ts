import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { queueProfileReview } from "@/lib/profile-review";
export async function POST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to submit a claim." },
      { status: 401 },
    );
  if (!["admin", "provider_owner"].includes(actor.role))
    return NextResponse.json(
      { error: "Hospital staff access required." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    const type = b.hospitalId ? "hospital" : "doctor";
    const id = b.hospitalId || b.doctorId;
    if (!id) throw Error("Choose a hospital or specialist.");
    const { data: record, error } = await supabaseAdmin
      .from(type === "hospital" ? "hospitals" : "doctors")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !record) throw Error("Profile not found.");
    const hospitalId = type === "hospital" ? id : record.primary_hospital_id;
    if (actor.role !== "admin" && actor.affiliated_hospital_id !== hospitalId)
      return NextResponse.json(
        { error: "You can only submit your affiliated hospital's profiles." },
        { status: 403 },
      );
    const field =
      type === "hospital"
        ? "summary"
        : record.professional_summary
          ? "professional_summary"
          : "qualifications";
    const review = await queueProfileReview(
      actor.id,
      type,
      id,
      field,
      record[field] || record.name || record.full_name,
      "Profile claim submitted",
      type === "doctor" ? { is_claimed: true } : {},
    );
    return NextResponse.json({
      success: true,
      review,
      notice: "Your claim was submitted for review. Verification is pending.",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Claim was not submitted." },
      { status: 400 },
    );
  }
}
