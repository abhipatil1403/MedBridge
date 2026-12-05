import { withAiSession } from "@/lib/ai-session-gate";
import { requireRole, workflowRpc } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

async function handleGET() {
  try {
    await requireRole(["coordinator", "case_manager", "admin"]);
    const [
      { data: cases },
      { data: rfqs },
      { data: tasks },
      { data: visaLetters },
    ] = await Promise.all([
      supabaseAdmin
        .from("cases")
        .select(
          "id, case_number, stage, target_specialty, preferred_cities, preferred_language, created_at, arrival_datetime, arrival_flight_number, hotel_preference, companion_count, patient:user_profiles!cases_patient_id_fkey(full_name)",
        )
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("quote_requests")
        .select(
          "id, case_id, hospital_id, status, created_at, updated_at, hospital:hospitals(id, name, city), case:cases(id, case_number, target_specialty)",
        )
        .order("created_at", { ascending: true }),
      supabaseAdmin
        .from("logistics_tasks")
        .select("id, case_id, task_type, status"),
      supabaseAdmin
        .from("visa_letters")
        .select("id,case_id,status,created_at")
        .eq("status", "requested"),
    ]);

    const now = Date.now();
    const stalledRfqs = (rfqs || [])
      .filter((r) => {
        if (r.status !== "pending_hospital") return false;
        const hours =
          (now - new Date(r.created_at).getTime()) / (1000 * 60 * 60);
        return hours > 18;
      })
      .map((r) => ({
        ...r,
        hours_elapsed: Math.round(
          (now - new Date(r.created_at).getTime()) / (1000 * 60 * 60),
        ),
      }));

    const pickupCaseIds = new Set(
      (tasks || [])
        .filter((t) => t.task_type === "airport_pickup")
        .map((t) => t.case_id),
    );

    const missingLogisticsCases = (cases || []).filter(
      (c) =>
        ["6_booking_confirmed", "7_travel_planning"].includes(c.stage) &&
        !pickupCaseIds.has(c.id),
    );

    return NextResponse.json({
      pendingVisaLetters: (visaLetters || []).filter(
        (v) => Date.now() - Date.parse(v.created_at) > 18 * 3600000,
      ),
      stalledRfqs,
      missingLogisticsCases,
      scannedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function handlePOST(req: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to continue." },
      { status: 401 },
    );
  if (!["admin", "coordinator", "case_manager"].includes(actor.role))
    return NextResponse.json(
      { error: "Care team access required." },
      { status: 403 },
    );
  try {
    const b = await req.json();
    if (b.action === "stage_logistics") {
      const tasks = await workflowRpc("mb_workflow", {
        p_action: "dispatch_logistics",
        p_actor: actor.id,
        p_payload: { caseId: b.caseId },
      });
      return NextResponse.json({ success: true, tasks });
    }
    if (b.action !== "send_ipd_reminder") throw Error("Choose a valid action.");
    const { data: rfq, error } = await supabaseAdmin
      .from("quote_requests")
      .select(
        "id,case_id,hospital_id,status,case:cases(case_number),hospital:hospitals(name)",
      )
      .eq("id", b.quoteRequestId)
      .single();
    if (
      error ||
      !rfq ||
      rfq.case_id !== b.caseId ||
      rfq.hospital_id !== b.hospitalId
    )
      throw Error("Hospital request not found.");
    if (rfq.status !== "pending_hospital")
      throw Error("This request no longer needs a hospital reply.");
    const { data: providers, error: peopleError } = await supabaseAdmin
      .from("user_profiles")
      .select("id")
      .eq("affiliated_hospital_id", rfq.hospital_id)
      .eq("role", "provider_owner")
      .eq("is_active", true);
    if (peopleError) throw peopleError;
    if (!providers?.length)
      throw Error(
        "This hospital has no active portal account. Contact the hospital directly or ask an administrator to link its staff account.",
      );
    const notices = await supabaseAdmin.from("notifications").insert(
      providers.map((p) => ({
        user_id: p.id,
        title: "Hospital reply requested",
        body:
          "Please review the pending quote request for " +
          (rfq.case as any)?.case_number,
        link_url: "/provider",
      })),
    );
    if (notices.error) throw notices.error;
    await logAuditEvent({
      actorId: actor.id,
      action: "hospital_reply_reminder_sent",
      entityType: "quote_requests",
      entityId: rfq.id,
      metadata: { case_id: rfq.case_id, hospital_id: rfq.hospital_id },
    });
    return NextResponse.json({
      success: true,
      reminded: true,
      hospitalName: (rfq.hospital as any)?.name,
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error ? e.message : "The action could not be completed.",
      },
      { status: 400 },
    );
  }
}

export const GET = withAiSession(handleGET);
export const POST = withAiSession(handlePOST);
