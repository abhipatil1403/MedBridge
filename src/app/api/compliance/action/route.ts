import { NextRequest, NextResponse } from "next/server";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["compliance_reviewer", "admin"]);
    const b = await req.json();
    if (!["approved", "reworded", "rejected"].includes(b.action))
      throw new Error("Invalid review action");
    const review = await workflowRpc("mb_role_action", {
      p_action: "resolve_review",
      p_actor: actor.id,
      p_payload: {
        reviewId: b.reviewId,
        status: b.action,
        notes: b.resolutionNotes,
        text: b.sanitizedText,
        ...(typeof b.expectedText === "string"
          ? { expectedText: b.expectedText }
          : {}),
      },
    });
    return NextResponse.json({ success: true, review });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Compliance update failed" },
      { status: 400 },
    );
  }
}
