import { AiError } from "./ai-workspace";
import { supabaseAdmin as db } from "./supabase/admin";
import { signUploadTicket, readUploadTicket } from "./upload-ticket";
import { validateReport } from "./upload-policy";
import { NextResponse } from "next/server";
import { extractTextFromPdf } from "./pdf-parser";
import { redactAgentText } from "./ai-engine";

/** Staff files stay in their own chat; they never create or alter a patient's case. */
export async function staffChatDocument(actor: any, session: any, body: any) {
  const prefix = `ai-chats/${actor.id}/${session.id}/`;
  if (body.action === "prepare") {
    validateReport({ name: body.name, size: body.size });
    const path =
      prefix +
      crypto.randomUUID() +
      "-" +
      body.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const { data, error } = await db.storage
      .from("case-documents")
      .createSignedUploadUrl(path);
    if (error) throw error;
    return NextResponse.json({
      path,
      token: data.token,
      receipt: signUploadTicket({
        caseId: session.id,
        path,
        name: body.name,
        size: body.size,
        category: "private_chat_report",
        expires: Date.now() + 3600000,
      }),
    });
  }
  if (body.action !== "finalize") throw new AiError("Choose an upload action.");
  const ticket = readUploadTicket(body.receipt);
  if (
    ticket.category !== "private_chat_report" ||
    ticket.caseId !== session.id ||
    !ticket.path.startsWith(prefix)
  )
    throw new AiError("This report belongs to a different conversation.", 403);
  validateReport({ name: ticket.name, size: ticket.size });
  const existing = await db
    .from("ai_messages")
    .select("id,role,content,cards,activity,created_at")
    .eq("session_id", session.id)
    .eq("user_id", actor.id)
    .contains("cards", JSON.stringify([{ storagePath: ticket.path }]))
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return NextResponse.json({ message: existing.data });
  const meta = await db.storage.from("case-documents").info(ticket.path);
  if (meta.error || meta.data?.size !== ticket.size)
    throw new AiError(
      "The uploaded report could not be verified. Choose it again.",
    );
  const { scanReport } = await import("./report-safety");
  await scanReport("case-documents", ticket.path, ticket.name);
  let extracted = "";
  try {
    if (/\.(pdf|txt)$/i.test(ticket.name)) {
      const file = await db.storage
        .from("case-documents")
        .download(ticket.path);
      if (file.error || !file.data) throw Error("Report unavailable");
      extracted = /\.pdf$/i.test(ticket.name)
        ? await extractTextFromPdf(Buffer.from(await file.data.arrayBuffer()))
        : (await file.data.text()).slice(0, 12000);
    } else if (typeof body.extractedText === "string")
      extracted = body.extractedText.slice(0, 12000);
  } catch {
    /* Keep the original when text extraction is unavailable. */
  }
  const card = {
    type: "document",
    id: crypto.randomUUID(),
    name: ticket.name,
    storagePath: ticket.path,
    chatSessionId: session.id,
    text: redactAgentText(extracted.slice(0, 12000), actor.full_name),
    notice:
      "Saved privately in this conversation. No patient case was created.",
  };
  const saved = await db
    .from("ai_messages")
    .insert({
      session_id: session.id,
      user_id: actor.id,
      role: "user",
      content: `Shared report: ${ticket.name}`,
      cards: [card],
    })
    .select("id,role,content,cards,activity,created_at")
    .single();
  if (saved.error) throw saved.error;
  return NextResponse.json({ message: saved.data });
}
