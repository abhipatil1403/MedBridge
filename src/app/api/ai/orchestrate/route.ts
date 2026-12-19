import currencyRegions from "@/data/region-currencies.json";
import { visibleCards } from "@/lib/assistant-navigation";
import { languageCode } from "@/lib/languages";
import { NextRequest, NextResponse } from "next/server";
import {
  checkAiRate,
  getAiActor,
  ownCase,
  ownSession,
  AiError,
  uuid,
} from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { runAiTurn, escalationBoundary } from "@/lib/ai-engine";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  let actor: any,
    session: any,
    body: any,
    token = crypto.randomUUID();
  try {
    actor = await getAiActor();
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin)
      throw new AiError("Open the assistant on MedBridge.", 403);
    if (Number(req.headers.get("content-length")) > 40000)
      throw new AiError("Please shorten your message.", 413);
    body = await req.json();
    if (
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.length > 8000
    )
      throw new AiError("Enter a message of 1–8,000 characters.");
    session = await ownSession(actor.id, body.sessionId);
    if ((body.caseId || session.case_id) && actor.role !== "patient")
      throw new AiError("Start a new chat for your current role.",403);
    if (body.caseId) {
      await ownCase(actor.id, body.caseId);
      const r = await db
        .from("ai_sessions")
        .update({ case_id: body.caseId })
        .eq("id", session.id)
        .eq("user_id", actor.id);
      if (r.error) throw r.error;
      session.case_id = body.caseId;
    }
    const now = new Date().toISOString();
    if (!escalationBoundary(body.message)) await checkAiRate(actor.id);
    const lock = await db
      .from("ai_sessions")
      .update({
        turn_token: token,
        busy_until: new Date(Date.now() + 90000).toISOString(),
        updated_at: now,
      })
      .eq("id", session.id)
      .eq("user_id", actor.id)
      .or(`busy_until.is.null,busy_until.lt.${now}`)
      .select("id")
      .maybeSingle();
    if (lock.error) throw lock.error;
    if (!lock.data)
      throw new AiError(
        "This conversation is still replying. Please wait a moment.",
        409,
      );
    const saved = await db.from("ai_messages").insert({
      id: uuid(body.requestId) ? body.requestId : crypto.randomUUID(),
      session_id: session.id,
      user_id: actor.id,
      role: "user",
      content: body.message.trim(),
    });
    if (saved.error) {
      await db
        .from("ai_sessions")
        .update({ busy_until: null, turn_token: null })
        .eq("id", session.id)
        .eq("turn_token", token);
      throw new AiError(
        "This message was already sent. Reload the conversation before retrying.",
        409,
      );
    }
    if (session.title === "New conversation")
      await db
        .from("ai_sessions")
        .update({ title: body.message.trim().slice(0, 70) })
        .eq("id", session.id)
        .eq("user_id", actor.id);
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof AiError
            ? e.message
            : "The assistant could not start. Please try again.",
      },
      { status: e instanceof AiError ? e.status : 503 },
    );
  }
  const encoder = new TextEncoder();
  let disconnected = false;
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (data: unknown) => {
        if (!disconnected)
          try {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(data)}\n\n`),
            );
          } catch {
            disconnected = true;
          }
      };
      const heartbeat = setInterval(() => emit({ type: "ping" }), 12000);
      emit({ type: "session", sessionId: session.id });
      try {
        const result = await runAiTurn(
          {
            actor,
            sessionId: session.id,
            caseId: session.case_id,
            message: body.message,
            language: languageCode(body.language),
            currency: currencyRegions.currencies.some(
              (c) => c.code === body.currency,
            )
              ? body.currency
              : "USD",
            signal: AbortSignal.any([req.signal, AbortSignal.timeout(48000)]),
          },
          (step) => emit({ type: "activity", step }),
        );
        const { data, error } = await db
          .from("ai_messages")
          .insert({
            session_id: session.id,
            user_id: actor.id,
            role: "assistant",
            content: result.content.slice(0, 16000),
            cards: visibleCards(actor.role, result.cards),
            activity: result.activity,
          })
          .select("id,role,content,cards,activity,created_at")
          .single();
        if (error) throw error;
        emit({ type: "answer", message: data });
      } catch (e) {
        // Keep operational diagnostics useful without logging prompts or medical records.
        console.error("care_assistant_turn_failed", {
          status: (e as any)?.status || null,
          code: (e as any)?.code || (e as any)?.error?.error?.code || null,
          name: e instanceof Error ? e.name : "UnknownError",
        });
        emit({
          type: "error",
          error:
            e instanceof AiError
              ? e.message
              : "The assistant could not finish this reply. Saved cases and handoffs remain available in your sidebar. Please try again.",
        });
      } finally {
        clearInterval(heartbeat);
        await db
          .from("ai_sessions")
          .update({
            busy_until: null,
            turn_token: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", session.id)
          .eq("user_id", actor.id)
          .eq("turn_token", token);
        if (!disconnected) controller.close();
      }
    },
    cancel() {
      disconnected = true;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
