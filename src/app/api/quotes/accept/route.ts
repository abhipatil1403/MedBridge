import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  accessibleCase,
  getActor,
  requireRole,
  workflowRpc,
} from "@/lib/workflow";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (!b.quoteId) throw new Error("Quote is required");
    const actor = await getActor();
    if (actor && actor.role !== "patient")
      throw new Error("Patient access required");
    const { data: q } = await supabaseAdmin
      .from("quotes")
      .select("case_id")
      .eq("id", b.quoteId)
      .single();
    if (!q) throw new Error("Quote not found");
    const c = await accessibleCase(q.case_id);
    if (b.caseId && b.caseId !== c.id)
      throw new Error("Quote does not belong to case");
    const result = await workflowRpc("mb_workflow", {
      p_action: "accept_quote",
      p_actor: actor?.id || c.patient_id,
      p_payload: { quoteId: b.quoteId },
    });
    return NextResponse.json({ success: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Quote transition failed" },
      { status: 400 },
    );
  }
}
