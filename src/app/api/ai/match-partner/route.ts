import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
async function handlePOST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const b = await req.json();
    const tasks = await workflowRpc("mb_workflow", {
      p_action: "dispatch_logistics",
      p_actor: actor.id,
      p_payload: { caseId: b.case_id },
    });
    return NextResponse.json({
      success: true,
      tasks,
      task: tasks.find(
        (t: any) => t.task_type === (b.task_type || "airport_pickup"),
      ),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Dispatch failed" },
      { status: 400 },
    );
  }
}

export const POST = withAiSession(handlePOST);
