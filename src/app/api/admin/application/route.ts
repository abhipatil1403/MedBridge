import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
export async function POST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (actor.role !== "admin")
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    if (!["approved", "rejected"].includes(b.status))
      throw Error("Choose a decision.");
    const { data: application, error } = await supabaseAdmin
      .from("partner_applications")
      .update({ status: b.status })
      .eq("id", b.applicationId)
      .eq("status", "pending")
      .select("*")
      .single();
    if (error) throw Error("This application changed. Refresh and try again.");
    await logAuditEvent({
      actorId: actor.id,
      action: "partner_application_reviewed",
      entityType: "partner_applications",
      entityId: application.id,
      metadata: { status: b.status },
    });
    return NextResponse.json({ application });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Decision was not saved." },
      { status: 400 },
    );
  }
}
