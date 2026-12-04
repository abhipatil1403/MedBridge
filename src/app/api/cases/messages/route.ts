import { NextRequest, NextResponse } from "next/server";
import { accessibleCase, getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const c = await accessibleCase(b.caseId);
    const actor = await getActor();
    if (!b.text?.trim() || b.text.length > 10000)
      throw new Error("Message must contain 1–10,000 characters");
    const { data: message, error } = await supabaseAdmin
      .from("case_messages")
      .insert({
        case_id: c.id,
        sender_id: actor?.id || c.patient_id,
        sender_type:
          actor && ["coordinator", "case_manager", "admin"].includes(actor.role)
            ? "coordinator"
            : actor?.role === "provider_owner"
              ? "doctor"
              : "patient",
        channel: "web_chatbot",
        message_text: b.text.trim(),
      })
      .select("*")
      .single();
    if (error) throw error;
    if (actor && actor.id !== c.patient_id) {
      const { error: noticeError } = await supabaseAdmin
        .from("notifications")
        .insert({
          user_id: c.patient_id,
          title: "New care team message",
          body: "You have a new message for " + c.case_number,
          link_url: "/patient/cases/" + c.id + "?tab=messages",
        });
      if (noticeError)
        console.error("Case message notification failed", noticeError.code);
    }
    return NextResponse.json({ success: true, message });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Message failed" },
      { status: 400 },
    );
  }
}
