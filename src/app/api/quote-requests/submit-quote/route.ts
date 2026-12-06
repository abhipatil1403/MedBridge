import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireRole, workflowRpc } from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole([
      "provider_owner",
      "doctor",
      "coordinator",
      "case_manager",
      "admin",
    ]);
    const b = await req.json();
    const requestId = b.quoteRequestId || b.requestId;
    const { data: r } = await supabaseAdmin
      .from("quote_requests")
      .select("*")
      .eq("id", requestId)
      .single();
    if (
      !r ||
      (actor.role !== "admin" && actor.affiliated_hospital_id !== r.hospital_id)
    )
      throw new Error("Unauthorized hospital request");
    if (!["admin", "provider_owner"].includes(actor.role)) {
      const grant = await supabaseAdmin
        .from("staff_permissions")
        .select("id")
        .eq("user_id", actor.id)
        .eq("hospital_id", r.hospital_id)
        .eq("capability", "quotes")
        .eq("is_active", true)
        .maybeSingle();
      if (grant.error || !grant.data)
        throw Error("Quotation permission required.");
    }
    const amount = Number(b.totalAmountUsd ?? b.amountUsd);
    const stay = Number(b.estimatedStayDays ?? b.stayDays ?? 7);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isInteger(stay) ||
      stay < 1 ||
      !b.treatmentPlanSummary?.trim()
    )
      throw new Error("Enter a valid amount, stay and treatment plan");
    const quote = await workflowRpc("mb_workflow", {
      p_action: "submit_quote",
      p_actor: actor.id,
      p_payload: {
        requestId,
        doctorId: b.doctorId,
        summary: b.treatmentPlanSummary,
        amount,
        stay,
        inclusions: b.inclusions || [],
        exclusions: b.exclusions || [],
        validUntil:
          b.validUntil ||
          new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      },
    });
    return NextResponse.json({ success: true, quote });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Quote submission failed" },
      { status: 400 },
    );
  }
}
