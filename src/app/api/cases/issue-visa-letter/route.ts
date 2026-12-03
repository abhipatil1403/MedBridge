import { NextRequest, NextResponse } from "next/server";
import { accessibleCase, requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const b = await req.json();
    const c = await accessibleCase(b.caseId);
    const url = new URL(b.visaLetterUrl);
    if (url.protocol !== "https:")
      throw new Error("An HTTPS letter URL is required");
    const hospitalId = actor.affiliated_hospital_id || b.hospitalId;
    if (!hospitalId || !c.shortlisted_hospital_ids?.includes(hospitalId))
      throw new Error("Hospital is not linked to this case");
    const updated = await workflowRpc("mb_workflow", {
      p_action: "issue_visa",
      p_actor: actor.id,
      p_payload: {
        caseId: c.id,
        hospitalId,
        url: url.href,
        reference: b.referenceNumber,
      },
    });
    return NextResponse.json({ success: true, case: updated });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Visa letter failed" },
      { status: 400 },
    );
  }
}
