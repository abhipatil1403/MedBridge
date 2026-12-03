import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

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
    } = body;

    if (!doctorId) {
      return NextResponse.json(
        { error: "doctorId is required" },
        { status: 400 },
      );
    }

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
    if (isAvailable !== undefined) updatePayload.is_claimed = isAvailable;

    const { data: updatedDoc, error: docError } = await supabaseAdmin
      .from("doctors")
      .update(updatePayload)
      .eq("id", doctorId)
      .select("*")
      .single();

    if (docError) {
      return NextResponse.json({ error: docError.message }, { status: 500 });
    }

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
