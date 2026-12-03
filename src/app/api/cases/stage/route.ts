import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const b = await req.json();
    const c = await workflowRpc("mb_workflow", {
      p_action: "stage_case",
      p_actor: actor.id,
      p_payload: { caseId: b.caseId, stage: b.nextStage || b.stage },
    });
    return NextResponse.json({ success: true, case: c });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Stage update failed" },
      { status: 400 },
    );
  }
}
