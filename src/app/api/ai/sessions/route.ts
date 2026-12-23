import { NextRequest, NextResponse } from "next/server";
import { visibleCards } from "@/lib/assistant-navigation";
import {
  getAiActor,
  ownCase,
  ownSession,
  sessionMessages,
  hydrateAiCards,
  AiError,
  aiContext,
} from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
function failure(e: unknown) {
  return NextResponse.json(
    {
      error:
        e instanceof AiError
          ? e.message
          : "Conversations could not be updated. Please try again.",
    },
    { status: e instanceof AiError ? e.status : 503 },
  );
}
export async function GET(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      id = req.nextUrl.searchParams.get("id");
    if (id)
      return NextResponse.json(
        {
          session: await ownSession(actor.id, id),
          messages: await hydrateAiCards(
            actor.id,
            (await sessionMessages(actor.id, id)).map(m => ({
              ...m, cards: visibleCards(actor.role, Array.isArray(m.cards) ? m.cards : []),
            })),
          ),
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    const [sessions, context] = await Promise.all([
      db
        .from("ai_sessions")
        .select("id,title,case_id,updated_at,busy_until")
        .eq("user_id", actor.id)
        .order("updated_at", { ascending: false })
        .limit(60),
      actor.role === "patient" ? aiContext(actor.id) : { cases: [], escalations: [], checkins: [] },
    ]);
    if (sessions.error) throw sessions.error;
    const plans=sessions.data.length?await db.from("mb_plans").select("session_id,steps").eq("owner_id",actor.id).eq("actor_role",actor.role).in("session_id",sessions.data.map(s=>s.id)):{data:[],error:null};
    if(plans.error)throw plans.error;
    const records=sessions.data.map(s=>{
      const steps=plans.data.find(v=>v.session_id===s.id)?.steps;
      return {...s,progress:Array.isArray(steps)?steps.map(v=>v.state):[]};
    });
    return NextResponse.json(
      { actor, sessions: records, context },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      body = await req.json();
    if (body.caseId && actor.role !== "patient") throw new AiError("Patient account required.",403);
    if (body.caseId) await ownCase(actor.id, body.caseId);
    const { data, error } = await db
      .from("ai_sessions")
      .insert({ user_id: actor.id, case_id: body.caseId || null })
      .select("id,title,case_id,updated_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ session: data });
  } catch (e) {
    return failure(e);
  }
}
export async function PATCH(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      b = await req.json(),
      session = await ownSession(actor.id, b.id);
    if (typeof b.title !== "string" || !b.title.trim() || b.title.length > 100)
      throw new AiError("Use a conversation name of 1–100 characters.");
    const { error } = await db
      .from("ai_sessions")
      .update({ title: b.title.trim(), updated_at: new Date().toISOString() })
      .eq("id", session.id)
      .eq("user_id", actor.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      b = await req.json(),
      s = await ownSession(actor.id, b.id);
    if (s.busy_until && Date.parse(s.busy_until) > Date.now())
      throw new AiError(
        "Wait for this reply to finish before deleting the conversation.",
        409,
      );
    const { error } = await db
      .from("ai_sessions")
      .delete()
      .eq("id", s.id)
      .eq("user_id", actor.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e) {
    return failure(e);
  }
}
