import { requireRole, accessibleCase } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const body = await req.json();
    const { caseId, hospitalId } = body;

    if (!caseId) {
      return NextResponse.json(
        { error: "caseId is required" },
        { status: 400 },
      );
    }

    const actorId = actor.id;

    const currentCase = await accessibleCase(caseId);
    const { data: booking } = await supabaseAdmin
      .from("quotes")
      .select("hospital_id")
      .eq("case_id", caseId)
      .eq("status", "accepted")
      .maybeSingle();
    if (!booking)
      return NextResponse.json(
        {
          error:
            "Confirm a hospital quote before requesting a visa invitation.",
        },
        { status: 400 },
      );
    if (hospitalId && hospitalId !== booking.hospital_id)
      return NextResponse.json(
        { error: "Visa requests must go to the booked hospital." },
        { status: 400 },
      );
    if (["issued", "granted"].includes(currentCase.visa_invitation_status))
      return NextResponse.json({ success: true, case: currentCase });
    // Update case visa_invitation_status to requested
    const { data: updatedCase, error: caseError } = await supabaseAdmin
      .from("cases")
      .update({
        visa_invitation_status: "requested",
      })
      .eq("id", caseId)
      .select("*")
      .single();

    if (caseError) {
      return NextResponse.json({ error: caseError.message }, { status: 500 });
    }

    // Insert alert in case_messages
    await supabaseAdmin.from("case_messages").insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: "coordinator",
      channel: "web_chatbot",
      message_text: `${actor.full_name || "Your care coordinator"} has submitted an official request to the Hospital International Patient Desk to generate your Indian e-Medical Visa Invitation Letter.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    await logAuditEvent({
      actorId,
      action: "VISA_INVITATION_LETTER_REQUESTED",
      entityType: "cases",
      entityId: caseId,
      metadata: { hospital_id: hospitalId || null },
    });

    return NextResponse.json({ success: true, case: updatedCase });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
