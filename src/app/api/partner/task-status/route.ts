import {sameOrigin,limitRequest} from "@/lib/request-security";
import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const actor = await requireRole(["local_partner", "admin"]);
    await limitRequest("trip:"+actor.id);
    const body = await req.json();
    const { taskId } = body;
    const status = body.status === "in_progress" ? "en_route" : body.status;

    if (!taskId || !status) {
      return NextResponse.json(
        { error: "taskId and status are required" },
        { status: 400 },
      );
    }

    if (!["assigned", "en_route", "completed", "delayed"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid logistics task status" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    const { data: existing } = await supabaseAdmin
      .from("logistics_tasks")
      .select("partner_id,status")
      .eq("id", taskId)
      .single();
    if (
      !existing ||
      !existing.partner_id ||
      (actor.role !== "admin" && existing.partner_id !== actor.id)
    )
      return NextResponse.json({ error: "Unauthorized task" }, { status: 403 });
    const next: Record<string, string[]> = {
      assigned: ["en_route", "delayed"],
      en_route: ["completed", "delayed"],
      delayed: ["en_route", "completed"],
      completed: [],
    };
    if (existing.status !== status && !next[existing.status]?.includes(status))
      return NextResponse.json(
        { error: "Invalid status transition" },
        { status: 400 },
      );
    const { data: updatedTask, error: taskError } = await supabaseAdmin
      .from("logistics_tasks")
      .update({ status })
      .eq("id", taskId)
      .eq("status", existing.status)
      .eq("partner_id", existing.partner_id)
      .select("*")
      .single();

    if (taskError) {
      return NextResponse.json(
        {
          error:
            taskError.code === "P0001"
              ? taskError.message
              : "Could not update task status.",
        },
        { status: taskError.code === "P0001" ? 400 : 500 },
      );
    }

    await logAuditEvent({
      actorId,
      action: "logistics_updated",
      entityType: "logistics_tasks",
      entityId: taskId,
      metadata: {
        task_type: updatedTask.task_type,
        new_status: status,
        patient_display_name: updatedTask.patient_display_name,
      },
    });

    // Notify Patient & Coordinator about Ground Logistics status update
    if (updatedTask.case_id) {
      const { data: c } = await supabaseAdmin
        .from("cases")
        .select("patient_id, assigned_coordinator_id")
        .eq("id", updatedTask.case_id)
        .maybeSingle();

      const taskLabel = updatedTask.task_type.replace("_", " ");
      const statusLabel = status.replace("_", " ");

      if (c?.patient_id) {
        await createNotification({
          userId: c.patient_id,
          title: `Ground Mobility: ${taskLabel}`,
          body: `Your ${taskLabel} service is now ${statusLabel}. Your assigned ground partner updated this task.`,
          linkUrl: `/patient/cases/${updatedTask.case_id}`,
        });
      }

      if (c?.assigned_coordinator_id) {
        await createNotification({
          userId: c.assigned_coordinator_id,
          title: `Ground Task ${statusLabel.toUpperCase()}: ${taskLabel}`,
          body: `Partner updated task for patient ${updatedTask.patient_display_name} to ${statusLabel}.`,
          linkUrl: `/ops/cases/${updatedTask.case_id}`,
        });
      }
    }

    return NextResponse.json({ success: true, task: updatedTask });
  } catch (err: any) {
    const message = err instanceof Error ? err.message : "Task update failed";
    const status = message === "Unauthorized" ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
