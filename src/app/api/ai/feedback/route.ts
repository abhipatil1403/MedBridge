import { NextRequest, NextResponse } from "next/server";
import { getAiActor } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { sameOrigin, limitRequest } from "@/lib/request-security";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const a = await getAiActor();
    await limitRequest("feedback:" + a.id);
    const b = await req.json();
    if (
      !["helpful", "incorrect", "unsafe", "unhelpful"].includes(b.rating) ||
      typeof b.comment !== "string" ||
      b.comment.length > 2000
    )
      throw Error("Choose a rating and use a comment up to 2,000 characters.");
    const m = await db
      .from("ai_messages")
      .select("id")
      .eq("id", b.messageId)
      .eq("user_id", a.id)
      .eq("role", "assistant")
      .single();
    if (m.error) throw Error("Answer unavailable.");
    const r = await db.from("ai_answer_feedback").upsert(
      {
        user_id: a.id,
        message_id: m.data.id,
        rating: b.rating,
        comment: b.comment,
      },
      { onConflict: "user_id,message_id" },
    );
    if (r.error) throw Error("Feedback could not be saved.");
    return NextResponse.json({ saved: true });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: Number((e as any)?.status) || 400 },
    );
  }
}
