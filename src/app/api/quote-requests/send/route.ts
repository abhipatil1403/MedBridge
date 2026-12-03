import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const b = await req.json();
    if (!b.caseId || !b.hospitalId)
      throw new Error("Case and hospital are required");
    const quoteRequest = await workflowRpc("mb_workflow", {
      p_action: "dispatch",
      p_actor: actor.id,
      p_payload: {
        caseId: b.caseId,
        hospitalId: b.hospitalId,
        doctorId: b.preferredDoctorId,
        notes: b.clinicalNotes || "Itemized treatment quote requested",
      },
    });
    return NextResponse.json({ success: true, quoteRequest });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Dispatch failed" },
      { status: 400 },
    );
  }
}
