import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["coordinator", "case_manager", "admin"]);
    const b = await req.json();
    const amount = Number(b.amountUsd);
    const stay = Number(b.stayDays);
    if (
      !b.caseId ||
      !b.hospitalId ||
      !b.treatmentPlanSummary?.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isInteger(stay) ||
      stay < 1
    )
      throw new Error("Enter a hospital, plan, amount and stay");
    const quote = await workflowRpc("mb_workflow", {
      p_action: "coordinator_quote",
      p_actor: actor.id,
      p_payload: {
        caseId: b.caseId,
        hospitalId: b.hospitalId,
        doctorId: b.doctorId,
        notes: b.treatmentPlanSummary,
        summary: b.treatmentPlanSummary,
        amount,
        stay,
        inclusions: b.inclusions || [],
        exclusions: b.exclusions || [],
        validUntil: new Date(Date.now() + 30 * 86400000)
          .toISOString()
          .slice(0, 10),
      },
    });
    return NextResponse.json({ success: true, quote });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Quote creation failed" },
      { status: 400 },
    );
  }
}
