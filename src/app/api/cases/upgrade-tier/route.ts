import { NextRequest, NextResponse } from "next/server";
import { accessibleCase, getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (!["Assisted", "Concierge"].includes(b.tier))
      return NextResponse.json(
        { error: "Choose a care plan" },
        { status: 400 },
      );
    const c = await accessibleCase(b.caseId);
    const actor = await getActor();
    const { data, error } = await supabaseAdmin
      .from("case_messages")
      .insert({
        case_id: c.id,
        sender_id: actor?.id || c.patient_id,
        sender_type:
          actor && ["coordinator", "case_manager", "admin"].includes(actor.role)
            ? "coordinator"
            : "patient",
        channel: "web_chatbot",
        message_text:
          "Requested " +
          b.tier +
          " care coordination. Confirm scope, charges and payment arrangements before activation.",
      })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({
      success: true,
      id: data.id,
      status: "requested",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Request unavailable" },
      { status: 400 },
    );
  }
}
