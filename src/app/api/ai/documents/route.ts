import { NextRequest, NextResponse } from "next/server";
import { getAiActor, ownSession, ownCase, AiError } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { signUploadTicket, readUploadTicket } from "@/lib/upload-ticket";
import { validateReport } from "@/lib/upload-policy";
import { extractTextFromPdf } from "@/lib/pdf-parser";
import { redactAgentText } from "@/lib/ai-engine";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      b = await req.json();
    if (actor.role !== "patient")
      throw new AiError("Upload reports from your patient account.", 403);
    const s = await ownSession(actor.id, b.sessionId);
    if (b.action === "prepare") {
      validateReport({ name: b.name, size: b.size });
      if (!/\.(pdf|jpe?g|png)$/i.test(b.name))
        throw new AiError("Choose a PDF, JPG or PNG report.");
      let caseId = s.case_id;
      if (!caseId) {
        const result = await db.rpc("mb_ai_case", {
          p_actor: actor.id,
          p_session: s.id,
          p_summary: "Medical reports shared for hospital review",
          p_specialty: "General Medicine",
          p_city: "",
        });
        if (result.error) throw result.error;
        caseId = result.data.id;
      }
      await ownCase(actor.id, caseId);
      const path = `cases/${caseId}/${crypto.randomUUID()}-${b.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { data, error } = await db.storage
        .from("case-documents")
        .createSignedUploadUrl(path);
      if (error) throw error;
      return NextResponse.json({
        caseId,
        path,
        token: data.token,
        receipt: signUploadTicket({
          caseId,
          path,
          name: b.name,
          size: b.size,
          category: "medical_report",
          expires: Date.now() + 3600000,
        }),
      });
    }
    if (b.action !== "finalize") throw new AiError("Choose an upload action.");
    const ticket = readUploadTicket(b.receipt);
    await ownCase(actor.id, ticket.caseId);
    if (s.case_id !== ticket.caseId)
      throw new AiError(
        "The report must belong to this conversation's case.",
        403,
      );
    const existing = await db
      .from("case_documents")
      .select("id,file_name,storage_path")
      .eq("storage_path", ticket.path)
      .eq("case_id", ticket.caseId)
      .maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data)
      return NextResponse.json({
        document: existing.data,
        notice: "This report is already saved in your case.",
      });
    const meta = await db.storage.from("case-documents").info(ticket.path);
    if (meta.error || meta.data?.size !== ticket.size || ticket.size > 20971520)
      throw new AiError(
        "The uploaded report could not be verified. Please choose it again.",
      );
    const { data: doc, error } = await db
      .from("case_documents")
      .insert({
        case_id: ticket.caseId,
        uploaded_by: actor.id,
        doc_category: "medical_report",
        file_name: ticket.name,
        storage_path: ticket.path,
        storage_bucket: "case-documents",
        is_medical_sensitive: true,
      })
      .select("id,file_name,storage_path")
      .single();
    if (error) throw error;
    let extracted = "",
      notice = "Report saved. Your care team can review the original file.";
    try {
      if (/\.pdf$/i.test(ticket.name)) {
        const download = await db.storage
          .from("case-documents")
          .download(ticket.path);
        if (download.error || !download.data) throw Error("Report unavailable");
        extracted = await extractTextFromPdf(
          Buffer.from(await download.data.arrayBuffer()),
        );
      } else if (typeof b.extractedText === "string")
        extracted = b.extractedText.slice(0, 12000);
      if (
        extracted.trim().length >= 20 &&
        !extracted.includes("NO_READABLE_TEXT")
      )
        notice =
          "Report saved. Readable text is available for your assistant and care team.";
      else extracted = "";
    } catch {
      /* The original report remains available for human review. */
    }
    const card = {
      type: "document",
      id: doc.id,
      name: doc.file_name,
      storagePath: doc.storage_path,
      text: redactAgentText(extracted.slice(0, 12000), actor.full_name),
      notice,
    };
    const saved = await db
      .from("ai_messages")
      .insert({
        session_id: s.id,
        user_id: actor.id,
        role: "user",
        content: `Shared report: ${doc.file_name}`,
        cards: [card],
      })
      .select("id,role,content,cards,activity,created_at")
      .single();
    if (saved.error) throw saved.error;
    return NextResponse.json({ document: doc, message: saved.data, notice });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof AiError
            ? e.message
            : "The report could not be attached. Your saved case remains available; please try again.",
      },
      { status: e instanceof AiError ? e.status : 503 },
    );
  }
}
