import { NextRequest, NextResponse } from "next/server";
import { accessibleCase, getActor, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const c = await accessibleCase(b.caseId);
    const actor = await getActor();
    if (
      b.companionCount !== undefined &&
      (!Number.isInteger(Number(b.companionCount)) ||
        Number(b.companionCount) < 0)
    )
      throw new Error("Invalid companion count");
    const result = await workflowRpc("mb_workflow", {
      p_action: "travel",
      p_actor: actor?.id || c.patient_id,
      p_payload: b,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Travel update failed" },
      { status: 400 },
    );
  }
}
