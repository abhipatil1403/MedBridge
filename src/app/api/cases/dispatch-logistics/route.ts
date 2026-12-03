import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const { caseId } = await req.json();
    const tasks = await workflowRpc("mb_workflow", {
      p_action: "dispatch_logistics",
      p_actor: actor.id,
      p_payload: { caseId },
    });
    return NextResponse.json({ success: true, tasks });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Dispatch failed" },
      { status: 400 },
    );
  }
}
