import { NextRequest, NextResponse } from "next/server";
import { getActor, workflowRpc } from "@/lib/workflow";
export async function POST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to manage assignments." },
      { status: 401 },
    );
  if (!["admin", "coordinator", "case_manager"].includes(actor.role))
    return NextResponse.json(
      { error: "Only the care team can assign transport." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    if (typeof b.taskId !== "string" || !b.taskId)
      throw Error("Choose an assignment.");
    if (b.partnerId != null && typeof b.partnerId !== "string")
      throw Error("Choose a valid partner.");
    if (b.scheduledAt && !Number.isFinite(Date.parse(b.scheduledAt)))
      throw Error("Enter a valid schedule.");
    for (const field of ["terminal", "hotel", "flightNumber", "instructions"])
      if (
        b[field] != null &&
        (typeof b[field] !== "string" || b[field].length > 2000)
      )
        throw Error("Check the travel details.");
    if (
      b.payoutUsd != null &&
      b.payoutUsd !== "" &&
      (!Number.isFinite(Number(b.payoutUsd)) || Number(b.payoutUsd) < 0)
    )
      throw Error("Enter a valid payout.");
    const task = await workflowRpc("mb_role_action", {
      p_action: "assign_transport",
      p_actor: actor.id,
      p_payload: {
        taskId: b.taskId,
        partnerId: b.partnerId || null,
        ...Object.fromEntries(
          [
            "scheduledAt",
            "terminal",
            "hotel",
            "flightNumber",
            "instructions",
            "payoutUsd",
          ]
            .filter((k) => Object.hasOwn(b, k))
            .map((k) => [k, b[k]]),
        ),
      },
    });
    return NextResponse.json({ task });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Assignment was not saved." },
      { status: 400 },
    );
  }
}
