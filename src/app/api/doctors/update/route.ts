import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";
import { queueProfileReview } from "@/lib/profile-review";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const body = await req.json();
    const {
      doctorId,
      qualifications,
      teleconsultFeeUsd,
      languagesSpoken,
      areasOfExpertise,
      isAvailable,
      isClaimed,
      yearsOfExperience,
    } = body;

    if (!doctorId) {
      return NextResponse.json(
        { error: "doctorId is required" },
        { status: 400 },
      );
    }

    const { data: existing } = await supabaseAdmin
      .from("doctors")
      .select(
        "primary_hospital_id,qualifications,professional_summary,full_name",
      )
      .eq("id", doctorId)
      .maybeSingle();
    if (
      !existing ||
      (actor.role !== "admin" &&
        existing.primary_hospital_id !== actor.affiliated_hospital_id)
    )
      return NextResponse.json(
        { error: "This specialist is outside your hospital roster." },
        { status: 403 },
      );
    const cookieStore = await cookies();
    const actorId = actor.id;

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (qualifications !== undefined)
      updatePayload.qualifications = qualifications;
    if (teleconsultFeeUsd !== undefined)
      updatePayload.teleconsult_fee_usd = Number(teleconsultFeeUsd);
    if (languagesSpoken !== undefined)
      updatePayload.languages_spoken = languagesSpoken;
    if (areasOfExpertise !== undefined)
      updatePayload.areas_of_expertise = areasOfExpertise;
    if (isAvailable !== undefined || isClaimed !== undefined)
      updatePayload.is_claimed = Boolean(isClaimed ?? isAvailable);
    if (yearsOfExperience !== undefined)
      updatePayload.years_of_experience = Number(yearsOfExperience);
    if (
      teleconsultFeeUsd !== undefined &&
      (!Number.isFinite(Number(teleconsultFeeUsd)) ||
        Number(teleconsultFeeUsd) < 0)
    )
      return NextResponse.json(
        { error: "Enter a valid consultation fee." },
        { status: 400 },
      );
    if (
      yearsOfExperience !== undefined &&
      (!Number.isInteger(Number(yearsOfExperience)) ||
        Number(yearsOfExperience) < 0)
    )
      return NextResponse.json(
        { error: "Enter valid years of experience." },
        { status: 400 },
      );

    await queueProfileReview(
      actor.id,
      "doctor",
      doctorId,
      "qualifications",
      String(qualifications ?? existing.qualifications ?? existing.full_name),
      "Specialist profile updated",
      updatePayload,
    );
    const { data: updatedDoc, error: docError } = await supabaseAdmin
      .from("doctors")
      .select("*")
      .eq("id", doctorId)
      .single();
    if (docError) throw docError;
    await logAuditEvent({
      actorId,
      action: "DOCTOR_ROSTER_UPDATED",
      entityType: "doctors",
      entityId: doctorId,
      metadata: updatePayload,
    });

    return NextResponse.json({ success: true, doctor: updatedDoc });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
