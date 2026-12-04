import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const body = await req.json();
    const { teleconsultationId, doctorSummaryNotes } = body;
    const notes = doctorSummaryNotes || body.summaryNotes;

    if (!teleconsultationId || !notes) {
      return NextResponse.json(
        { error: "teleconsultationId and notes are required" },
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
    const { data: updatedTc, error: tcError } = await supabaseAdmin
      .from("teleconsultations")
      .update({
        status: "completed",
        doctor_summary_notes: notes,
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
        message_text: `Written Specialist Opinion Delivered by ${updatedTc.doctor?.full_name || "Specialist"}: "${doctorSummaryNotes}". Full clinical opinion is stored in your consultation records.`,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      });
    }

    await logAuditEvent({
      actorId,
      action: "TELECONSULTATION_NOTES_SUBMITTED",
      entityType: "teleconsultations",
      entityId: teleconsultationId,
      metadata: { notes_snippet: notes.slice(0, 100) },
    });

    return NextResponse.json({ success: true, teleconsultation: updatedTc });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
