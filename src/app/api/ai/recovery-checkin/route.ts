import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { getActor, accessibleCase } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
async function handlePOST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to send a check-in." },
      { status: 401 },
    );
  if (actor.role !== "patient")
    return NextResponse.json(
      { error: "Patient access required." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    const text = b.symptomsText ?? b.patient_notes;
    const days = Number(b.daysPostOp ?? b.days_post_op);
    if (
      typeof text !== "string" ||
      !text.trim() ||
      text.length > 10000 ||
      !Number.isSafeInteger(days) ||
      days < 0
    )
      throw Error("Enter the day after treatment and your check-in notes.");
    const c = await accessibleCase(b.caseId ?? b.case_id);
    if (
      !["8_in_treatment", "9_post_treatment_followup", "10_closed"].includes(
        c.stage,
      )
    )
      throw Error(
        "Recovery check-ins become available after treatment starts.",
      );
    const { data: message, error } = await supabaseAdmin
      .from("case_messages")
      .insert({
        case_id: c.id,
        sender_id: actor.id,
        sender_type: "patient",
        channel: "web_chatbot",
        message_text: `Recovery check-in · day ${days}: ${text.trim()}`,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      })
      .select("id")
      .single();
    if (error) throw error;
    const { data: quotes } = await supabaseAdmin
      .from("quotes")
      .select("hospital_id")
      .eq("case_id", c.id)
      .eq("status", "accepted");
    const ids = [...new Set((quotes || []).map((q) => q.hospital_id))];
    const { data: staff } = await supabaseAdmin
      .from("user_profiles")
      .select("id,role,affiliated_hospital_id")
      .eq("is_active", true)
      .in("role", ["admin", "coordinator", "case_manager", "provider_owner"]);
    const recipients = (staff || []).filter(
      (s) =>
        s.role === "admin" ||
        (s.role === "provider_owner"
          ? ids.includes(s.affiliated_hospital_id)
          : !c.assigned_coordinator_id || s.id === c.assigned_coordinator_id),
    );
    if (recipients.length)
      await supabaseAdmin.from("notifications").insert(
        recipients.map((s) => ({
          user_id: s.id,
          title: "Patient check-in received",
          body: "Review the patient update for " + c.case_number,
          link_url:
            s.role === "admin"
              ? "/admin/operations/" + c.id
              : s.role === "provider_owner"
                ? "/provider?tab=consultations"
                : "/ops/cases/" + c.id,
        })),
      );
    return NextResponse.json({
      success: true,
      messageId: message.id,
      assessment: {
        is_emergency: null,
        severity_level: "REVIEW_PENDING",
        identified_symptoms: [],
        clinical_rationale:
          "Your check-in was saved to your case for the care team to review.",
        patient_advice:
          "Contact your treating team for guidance. If your concern is urgent, seek local emergency care.",
        requires_treating_surgeon_escalation: null,
        requires_emergency_room_transit: null,
      },
      emergency_alert_dispatched: false,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Check-in was not saved." },
      { status: 400 },
    );
  }
}

export const POST = withAiSession(handlePOST);
