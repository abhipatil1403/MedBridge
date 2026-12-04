import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createNotification } from "@/lib/notifications";
export async function POST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to review requests." },
      { status: 401 },
    );
  if (!["admin", "compliance_reviewer"].includes(actor.role))
    return NextResponse.json(
      { error: "Review access is required." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    if (
      !["reviewing", "needs_information", "closed"].includes(b.status) ||
      typeof b.notes !== "string" ||
      b.notes.trim().length < 5 ||
      b.notes.length > 2000
    )
      throw Error("Choose a status and add a review note.");
    const { data: original, error } = await supabaseAdmin
      .from("audit_logs")
      .select("id,actor_id,entity_id")
      .eq("id", b.requestId)
      .eq("action", "dpdp_deletion_requested")
      .single();
    if (error || !original) throw Error("Request not found.");
    const { data: resolution, error: saveError } = await supabaseAdmin
      .from("audit_logs")
      .insert({
        actor_id: actor.id,
        action: "account_request_reviewed",
        entity_type: "user_profile",
        entity_id: original.entity_id,
        metadata: {
          request_id: original.id,
          status: b.status,
          notes: b.notes.trim(),
        },
      })
      .select("*")
      .single();
    if (saveError) throw saveError;
    await createNotification({
      userId: original.actor_id,
      title: "Your account request was reviewed",
      body: b.notes.trim(),
      linkUrl: "/profile",
    });
    return NextResponse.json({ resolution });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Review was not saved." },
      { status: 400 },
    );
  }
}
