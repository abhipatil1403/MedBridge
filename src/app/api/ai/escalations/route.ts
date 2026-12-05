import { NextRequest, NextResponse } from "next/server";
import { getAiActor, AiError, uuid } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
async function desk() {
  const actor = await getAiActor();
  if (!["coordinator", "case_manager", "admin"].includes(actor.role))
    throw new AiError("Care team access required.", 403);
  return actor;
}
const failure = (e: unknown) =>
  NextResponse.json(
    {
      error:
        e instanceof AiError ? e.message : "The handoff could not be updated.",
    },
    { status: e instanceof AiError ? e.status : 503 },
  );
export async function GET(req: NextRequest) {
  try {
    await desk();
    const id = req.nextUrl.searchParams.get("id");
    let query = db
      .from("escalations")
      .select(
        id
          ? "*"
          : "id,case_id,session_id,patient_name,country,language,escalation_reason,ai_summary,status,claimed_by,created_at",
      );
    const caseId = req.nextUrl.searchParams.get("caseId");
    if (caseId) {
      if (!uuid(caseId)) throw new AiError("Case unavailable.", 404);
      query = query.eq("case_id", caseId);
    }
    if (id) {
      if (!uuid(id)) throw new AiError("Handoff unavailable.", 404);
      query = query.eq("id", id);
    } else query = query.neq("status", "resolved");
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(id ? 1 : 50);
    if (error) throw error;
    return NextResponse.json(
      { escalations: data || [] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const actor = await desk(),
      b = await req.json();
    if (
      !uuid(b.id) ||
      typeof (b.reply || "") !== "string" ||
      (b.reply || "").length > 10000
    )
      throw new AiError(
        "Choose a handoff and enter a reply under 10,000 characters.",
      );
    const { data, error } = await db.rpc("mb_ai_claim", {
      p_actor: actor.id,
      p_escalation: b.id,
      p_reply: b.reply || null,
      p_resolve: b.resolve === true,
    });
    if (error)
      throw new AiError(
        /Another coordinator|Already resolved/.test(error.message)
          ? error.message
          : "The handoff could not be claimed. Refresh and try again.",
        409,
      );
    return NextResponse.json({ success: true, ...data });
  } catch (e) {
    return failure(e);
  }
}
