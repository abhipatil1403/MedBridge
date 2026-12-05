import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getAiActor, ownCase, AiError } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function POST(req: NextRequest) {
  try {
    const actor = await getAiActor();
    if (Number(req.headers.get("content-length")) > 3500000)
      throw new AiError("This saved chat is too large to import.", 413);
    const b = await req.json();
    if (b.accountId !== actor.id)
      throw new AiError(
        "Only this account's saved chats can be imported.",
        403,
      );
    if (
      typeof b.key !== "string" ||
      !b.key.startsWith(`medbridge_conversations_v1:${actor.id}:`) ||
      b.key.length > 500 ||
      typeof b.title !== "string" ||
      !b.title.trim() ||
      !Array.isArray(b.messages) ||
      !b.messages.length ||
      b.messages.length > 50
    )
      throw new AiError("This saved conversation could not be imported.");
    const messages = b.messages.map((m: any) => {
      if (
        !m ||
        !["user", "assistant"].includes(m.role) ||
        typeof m.content !== "string"
      )
        throw new AiError("Saved messages are invalid.");
      return { role: m.role, content: m.content.slice(0, 16000) };
    });
    let caseId = null;
    if (b.caseId)
      try {
        caseId = (await ownCase(actor.id, b.caseId)).id;
      } catch (e) {
        if (!(e instanceof AiError && e.status === 404)) throw e;
      }
    const r = await db.rpc("mb_ai_import", {
      p_actor: actor.id,
      p_key: createHash("sha256").update(b.key).digest("hex"),
      p_title: b.title.slice(0, 100),
      p_case: caseId,
      p_messages: messages,
    });
    if (r.error)
      throw new AiError(
        "Your saved chat could not be imported. The browser copy is unchanged.",
        503,
      );
    return NextResponse.json({ sessionId: r.data });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof AiError
            ? e.message
            : "The saved chat could not be imported.",
      },
      { status: e instanceof AiError ? e.status : 503 },
    );
  }
}
