import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getActor } from "@/lib/workflow";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  try {
    const actor = await getActor();
    if (!actor)
      return NextResponse.json(
        { error: "Sign in to request a review of your account." },
        { status: 401 },
      );
    if (actor.role !== "patient")
      return NextResponse.json(
        { error: "This request is available to patient accounts." },
        { status: 403 },
      );
    const body = await req.json();
    const reason =
      body.reason ||
      "Account holder requested account and record deletion review.";
    if (typeof reason !== "string" || reason.length > 1000)
      return NextResponse.json(
        { error: "Use a reason of up to 1,000 characters." },
        { status: 400 },
      );
    const { data: request, error } = await supabaseAdmin
      .from("audit_logs")
      .insert({
        actor_id: actor.id,
        action: "dpdp_deletion_requested",
        entity_type: "user_profile",
        entity_id: actor.id,
        metadata: {
          reason,
          requested_at: new Date().toISOString(),
          status: "pending_review",
        },
      })
      .select("id")
      .single();
    if (error || !request) throw new Error("Request was not saved");
    const { data: reviewer } = await supabaseAdmin
      .from("user_profiles")
      .select("id")
      .eq("role", "compliance_reviewer")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (reviewer) {
      const { error: notificationError } = await supabaseAdmin
        .from("notifications")
        .insert({
          user_id: reviewer.id,
          title: "Account deletion review requested",
          body: `An account holder requested deletion review. Audit reference: ${request.id}.`,
          link_url: "/compliance",
        });
      if (notificationError)
        console.warn("Deletion review notification could not be delivered.");
    }
    return NextResponse.json({
      success: true,
      request_id: request.id,
      message: `Your request was saved for review. Reference: ${request.id.slice(0, 8)}. Your account remains available while it is reviewed.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Your request could not be saved. Please try again." },
      { status: 503 },
    );
  }
}
