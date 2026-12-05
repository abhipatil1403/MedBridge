import {
  checkAiRate,
  getAiActor,
  ownCase,
  ownSession,
  AiError,
} from "./ai-workspace";
import { supabaseAdmin as db } from "./supabase/admin";
import { runAiTurn, escalationBoundary } from "./ai-engine";
export async function runPatientAgentChat({
  messages,
  caseId,
  sessionId,
}: {
  messages: any[];
  caseId?: string;
  sessionId?: string;
}) {
  const actor = await getAiActor();
  if (caseId) await ownCase(actor.id, caseId);
  const text = String(messages?.at(-1)?.content || "").trim();
  if (!text || text.length > 8000)
    throw new AiError("Enter a message of 1–8,000 characters.");
  if (!escalationBoundary(text)) await checkAiRate(actor.id);
  let id = sessionId;
  if (id) await ownSession(actor.id, id);
  else {
    const r = await db
      .from("ai_sessions")
      .insert({
        user_id: actor.id,
        case_id: caseId || null,
        title: text.slice(0, 70),
      })
      .select("id")
      .single();
    if (r.error) throw r.error;
    id = r.data.id;
  }
  const saved = await db
    .from("ai_messages")
    .insert({ session_id: id, user_id: actor.id, role: "user", content: text });
  if (saved.error) throw saved.error;
  const result = await runAiTurn(
    {
      actor,
      sessionId: id!,
      caseId,
      message: text,
      currency: "USD",
      signal: AbortSignal.timeout(45000),
    },
    () => {},
  );
  const final = await db.from("ai_messages").insert({
    session_id: id,
    user_id: actor.id,
    role: "assistant",
    content: result.content,
    cards: result.cards,
    activity: result.activity,
  });
  if (final.error) throw final.error;
  return {
    sessionId: id,
    emergency_triggered: false,
    clinical_refusal_triggered: false,
    message: {
      role: "assistant",
      content: result.content,
      agentSteps: result.activity,
      uiCards: result.cards,
    },
  };
}
