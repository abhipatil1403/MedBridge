import { readUploadTicket } from "@/lib/upload-ticket";
import { accessibleCase } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { extractTextFromPdf } from "@/lib/pdf-parser";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { receipt, analyzeWithAi = false } = await req.json();
    const ticket = readUploadTicket(receipt);
    const {
      caseId,
      path: storagePath,
      name: fileName,
      category: specifiedCategory,
    } = ticket;
    const accessible = await accessibleCase(caseId);
    const runAi = analyzeWithAi === true;
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from("case_documents")
      .select("*")
      .eq("storage_path", storagePath)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing)
      return NextResponse.json({ success: true, document: existing });
    const { data: metadata, error: metadataError } = await supabaseAdmin.storage
      .from("case-vault")
      .info(storagePath);
    if (metadataError || !metadata)
      throw new Error(
        "Upload was not received. Please choose the report again.",
      );
    if (metadata.size !== ticket.size || metadata.size > 20 * 1024 * 1024) {
      await supabaseAdmin.storage.from("case-vault").remove([storagePath]);
      throw new Error(
        "Report size does not match the upload. Choose a report up to 20 MB.",
      );
    }
    const { scanReport } = await import("@/lib/report-safety");
    await scanReport("case-vault", storagePath, fileName);
    const { data: newDoc, error: docErr } = await supabaseAdmin
      .from("case_documents")
      .insert({
        case_id: caseId,
        uploaded_by: accessible.patient_id,
        doc_category: specifiedCategory,
        file_name: fileName,
        storage_path: storagePath,
        is_medical_sensitive: true,
      })
      .select()
      .single();
    if (docErr) throw docErr;
    const { data: signedData } = await supabaseAdmin.storage
      .from("case-vault")
      .createSignedUrl(storagePath, 3600);
    const signedUrl = signedData?.signedUrl || "";
    let analysisWarning: string | undefined;
    // 3. Extract text content for Groq AI Document Pre-Organizer
    let extractedText = "";
    if (runAi) {
      try {
        const { data: file, error: downloadError } = await supabaseAdmin.storage
          .from("case-vault")
          .download(storagePath);
        if (downloadError || !file)
          throw new Error("Could not read the uploaded report.");
        const buffer = Buffer.from(await file.arrayBuffer());
        if (fileName.toLowerCase().endsWith(".pdf"))
          extractedText = await extractTextFromPdf(buffer);
        else if (fileName.toLowerCase().endsWith(".txt"))
          extractedText = buffer.toString("utf-8");
      } catch {
        analysisWarning =
          "Report saved. Text extraction is unavailable; your care team can review the original.";
      }
    }
    // Never infer clinical findings from a filename or an unreadable scan.
    if (runAi && (!extractedText || extractedText.trim().length < 20)) {
      analysisWarning =
        "Report saved. No readable text was found; your care team can review the original file.";
    }
    // 4. Run Groq AI Pre-Organizer Agent if requested
    let extraction: any = null;
    if (runAi && extractedText.trim().length >= 20) {
      const systemPrompt = `You are the MedBridge India Document Pre-Organizer Agent (PRD BOT-8).
Your task is to parse unstructured clinical notes, discharge summaries, imaging reports, or pathology lab results uploaded by an international patient or coordinator.
Extract structured clinical and administrative data to accelerate hospital quote issuance.

Output MUST be a valid JSON object matching:
{
  "document_category": "discharge_summary" | "imaging_report" | "pathology_lab" | "prescription" | "other",
  "extracted_condition": "string (primary diagnosis, suspected disease, or complaint)",
  "target_specialty": "string (e.g., Cardiology, Oncology, Orthopedics, Neurology, Organ Transplants, Urology, IVF, Spine Surgery)",
  "clinical_parameters": [
    { "metric": "string", "value": "string", "interpretation": "string or normal/abnormal" }
  ],
  "suggested_procedures": [
    "string (e.g., Coronary Artery Bypass Graft (CABG), Total Knee Replacement, Robotic Prostatectomy)"
  ],
  "missing_critical_records": [
    "string (e.g., Recent coronary angiography CD within 30 days, Histopathology tissue block report, Pre-op MRI contrast study)"
  ],
  "summary_paragraph": "A clear, factual 2-3 sentence administrative summary for the hospital international patient team.",
  "non_diagnostic_disclaimer": "This summary is an automated pre-organization tool for administrative coordination and does not constitute medical diagnosis or advice under the Indian Medical Council Regulations 2002."
}
Do not include any markdown backticks or commentary outside the JSON object.`;

      try {
        const completion = await groq.chat.completions.create({
          model: GROQ_MODELS.REASONING_AGENT,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Document File: ${fileName}\n\nDocument Text Content:\n"""\n${extractedText.slice(0, 10000)}\n"""`,
            },
          ],
          temperature: 0.1,
          response_format: { type: "json_object" },
        });

        const responseText = completion.choices[0]?.message?.content || "{}";
        extraction = JSON.parse(responseText);
      } catch (aiErr) {
        console.warn("Groq extraction error:", aiErr);
        analysisWarning =
          "Report saved. AI organization is unavailable; your care team can review the original.";
      }
    }

    // 7. Audit Log
    try {
      await supabaseAdmin.from("audit_logs").insert({
        actor_id: null,
        action: "FILE_VAULT_UPLOADED",
        entity_type: "case_documents",
        entity_id: newDoc?.id || caseId,
        metadata: {
          file_name: fileName,
          file_size: metadata.size,
          storage_path: storagePath,
          category: specifiedCategory,
          ai_organized: Boolean(extraction),
        },
      });
    } catch {
      // Non-critical audit log
    }

    return NextResponse.json({
      success: true,
      document: newDoc,
      signedUrl,
      extraction,
      analysisWarning,
    });
  } catch (err: any) {
    console.error("Vault upload handler error:", err);
    return NextResponse.json(
      { error: err.message || "Server error" },
      { status: 500 },
    );
  }
}
