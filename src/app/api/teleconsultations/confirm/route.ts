import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const body = await req.json();
    const { teleconsultationId, confirmedSlot, meetingLink } = body;

    if (!teleconsultationId) {
      return NextResponse.json(
        { error: "teleconsultationId is required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    const { data: consult } = await supabaseAdmin
      .from("teleconsultations")
      .select("hospital_id")
      .eq("id", teleconsultationId)
      .single();
    if (
      !consult ||
      (actor.role !== "admin" &&
        consult.hospital_id !== actor.affiliated_hospital_id)
    )
      throw new Error("Unauthorized consultation");
    if (
      !confirmedSlot ||
      !meetingLink ||
      new URL(meetingLink).protocol !== "https:"
    )
      throw new Error("Confirm a slot and an HTTPS meeting link");
    const link =
      meetingLink ||
      `https://meet.medbridge.in/room/mb-teleconsult-${teleconsultationId.slice(0, 8)}`;
    const slot =
      confirmedSlot || new Date(Date.now() + 86400000 * 2).toISOString();

    const { data: updatedTc, error: tcError } = await supabaseAdmin
      .from("teleconsultations")
      .update({
        status: "confirmed",
        confirmed_slot: slot,
        meeting_link: link,
      })
      .eq("id", teleconsultationId)
      .select("*, doctor:doctors(*)")
      .single();

    if (tcError) {
      return NextResponse.json({ error: tcError.message }, { status: 500 });
    }

    // Insert alert in case_messages
    if (updatedTc.case_id) {
      await supabaseAdmin.from("case_messages").insert({
        case_id: updatedTc.case_id,
        sender_id: actorId,
        sender_type: "doctor",
        channel: "web_chatbot",
        message_text: `Teleconsultation slot confirmed with ${updatedTc.doctor?.full_name || "Specialist"} for ${new Date(slot).toUTCString()}. Secure Video Room link: ${link}`,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      });
    }

    await logAuditEvent({
      actorId,
      action: "TELECONSULTATION_CONFIRMED",
      entityType: "teleconsultations",
      entityId: teleconsultationId,
      metadata: { confirmed_slot: slot, meeting_link: link },
    });

    return NextResponse.json({ success: true, teleconsultation: updatedTc });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
