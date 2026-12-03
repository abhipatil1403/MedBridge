import { requireRole, workflowRpc } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole(["coordinator", "case_manager", "admin"]);
    const [{ data: cases }, { data: rfqs }, { data: tasks }] =
      await Promise.all([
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
      ]);

    const now = Date.now();
    const stalledRfqs = (rfqs || [])
      .filter((r) => {
        if (r.status !== "pending_hospital") return false;
        const hours =
          (now - new Date(r.created_at).getTime()) / (1000 * 60 * 60);
        return hours > 24;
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
      stalledRfqs,
      missingLogisticsCases,
      scannedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, quoteRequestId, caseId, hospitalId } = body;

    const cookieStore = await cookies();
    const actorId = cookieStore.get("medbridge_user_id")?.value || null;

    if (action === "send_ipd_reminder") {
      if (!quoteRequestId || !caseId) {
        return NextResponse.json(
          { error: "quoteRequestId and caseId are required" },
          { status: 400 },
        );
      }

      const [{ data: rfq }, { data: hosp }] = await Promise.all([
        supabaseAdmin
          .from("quote_requests")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", quoteRequestId)
          .select("*, case:cases(case_number, target_specialty)")
          .single(),
        hospitalId
          ? supabaseAdmin
              .from("hospitals")
              .select("id, name")
              .eq("id", hospitalId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      const hospName = hosp?.name || "Partner Hospital";
      const caseNum = (rfq?.case as any)?.case_number || "Active Case";

      // Notify affiliated hospital provider(s)
      if (hospitalId) {
        const { data: providers } = await supabaseAdmin
          .from("user_profiles")
          .select("id")
          .eq("affiliated_hospital_id", hospitalId);

        for (const p of providers || []) {
          await createNotification({
            userId: p.id,
            title: `SLA Reminder (>24h): Pending Quote for ${caseNum}`,
            body: `MedBridge Watchdog flagged pending RFQ for ${(rfq?.case as any)?.target_specialty || "patient case"}. Please submit itemized package quote in Provider Desk.`,
            linkUrl: "/provider",
          });
        }
      }

      await supabaseAdmin.from("case_messages").insert({
        case_id: caseId,
        sender_id: actorId,
        sender_type: "coordinator",
        channel: "web_chatbot",
        message_text: `[Watchdog SLA Reminder Sent] Automated priority follow-up dispatched to ${hospName} IPD Desk regarding pending surgical quote for ${caseNum}.`,
        ai_model_version: "watchdog-agent",
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      });

      await logAuditEvent({
        actorId,
        action: "WATCHDOG_IPD_REMINDER_SENT",
        entityType: "quote_requests",
        entityId: quoteRequestId,
        metadata: {
          case_id: caseId,
          hospital_id: hospitalId,
          hospital_name: hospName,
        },
      });

      return NextResponse.json({
        success: true,
        reminded: true,
        hospitalName: hospName,
      });
    }

    if (action === "stage_logistics") {
      const actor = await requireRole(["coordinator", "case_manager", "admin"]);
      const tasks = await workflowRpc("mb_workflow", {
        p_action: "dispatch_logistics",
        p_actor: actor.id,
        p_payload: { caseId },
      });
      return NextResponse.json({ success: true, tasks });
    }

    return NextResponse.json(
      { error: "Unknown watchdog action" },
      { status: 400 },
    );
  } catch (err: any) {
    console.error("Watchdog Action Error:", err);
    return NextResponse.json(
      { error: err.message || "Watchdog action failed" },
      { status: 500 },
    );
  }
}
