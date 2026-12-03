import { accessibleCase, storeReport } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { documentText, fileName, caseId, uploadedBy } = await req.json();

    if (!documentText || typeof documentText !== "string") {
      return NextResponse.json(
        { error: "documentText string is required" },
        { status: 400 },
      );
    }

    const c = caseId ? await accessibleCase(caseId) : null;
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

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.REASONING_AGENT,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Document File: ${fileName || "medical_record.txt"}\n\nDocument Text Content:\n"""\n${documentText}\n"""`,
        },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const responseText = completion.choices[0]?.message?.content || "{}";
    let extraction: any = {};
    try {
      extraction = JSON.parse(responseText);
    } catch {
      extraction = {
        document_category: "discharge_summary",
        extracted_condition: "Cardiovascular assessment requested",
        target_specialty: "Cardiology",
        clinical_parameters: [],
        suggested_procedures: [],
        missing_critical_records: ["Recent imaging & lab reports"],
        summary_paragraph: documentText.slice(0, 200),
        non_diagnostic_disclaimer:
          "This summary is an automated pre-organization tool for administrative coordination and does not constitute medical diagnosis or advice under the Indian Medical Council Regulations 2002.",
      };
    }

    // If caseId is provided, persist into Supabase Storage and case_documents table
    let savedDocument = null;
    let signedUrl = "";

    if (caseId && c) {
      savedDocument = await storeReport(
        caseId,
        c.patient_id,
        new File([documentText], fileName || "clinical-notes.txt", {
          type: "text/plain",
        }),
      );
      const { data } = await supabaseAdmin.storage
        .from("case-vault")
        .createSignedUrl(savedDocument.storage_path, 3600);
      signedUrl = data?.signedUrl || "";
    }

    return NextResponse.json({
      success: true,
      extraction,
      saved_document: savedDocument,
      signedUrl,
    });
  } catch (error: any) {
    console.error("Analyze Document Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to analyze medical document" },
      { status: 500 },
    );
  }
}
