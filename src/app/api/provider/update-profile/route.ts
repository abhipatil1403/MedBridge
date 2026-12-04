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
      hospitalId,
      doctorId,
      bedCount,
      summary,
      bioText,
      teleconsultFeeUsd,
    } = body;

    if (!hospitalId && !doctorId) {
      return NextResponse.json(
        { error: "hospitalId or doctorId is required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    if (actor.role !== "admin") {
      if (hospitalId && hospitalId !== actor.affiliated_hospital_id)
        return NextResponse.json(
          { error: "You can only update your affiliated hospital." },
          { status: 403 },
        );
      if (doctorId) {
        const { data: existing } = await supabaseAdmin
          .from("doctors")
          .select("primary_hospital_id")
          .eq("id", doctorId)
          .maybeSingle();
        if (
          !existing ||
          existing.primary_hospital_id !== actor.affiliated_hospital_id
        )
          return NextResponse.json(
            { error: "This specialist is outside your hospital roster." },
            { status: 403 },
          );
      }
    }
    if (hospitalId) {
      const updateData: Record<string, any> = {};
      if (bedCount !== undefined) updateData.bed_count = Number(bedCount);
      if (summary !== undefined) updateData.summary = summary;

      const { data: hospital, error } = await supabaseAdmin
        .from("hospitals")
        .update(updateData)
        .eq("id", hospitalId)
        .select("*")
        .single();

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: "HOSPITAL_PROFILE_UPDATED",
        entityType: "hospitals",
        entityId: hospitalId,
        metadata: { hospital_name: hospital.name, ...updateData },
      });

      return NextResponse.json({ success: true, hospital });
    } else {
      const updateData: Record<string, any> = {};
      if (bioText !== undefined) updateData.summary = bioText;
      if (teleconsultFeeUsd !== undefined)
        updateData.teleconsult_fee_usd = Number(teleconsultFeeUsd);

      const { data: doctor, error } = await supabaseAdmin
        .from("doctors")
        .update(updateData)
        .eq("id", doctorId)
        .select("*")
        .single();

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: "DOCTOR_PROFILE_UPDATED",
        entityType: "doctors",
        entityId: doctorId,
        metadata: { doctor_name: doctor.full_name, ...updateData },
      });

      return NextResponse.json({ success: true, doctor });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
