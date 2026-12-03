import { accessibleCase } from '@/lib/workflow';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { extractTextFromPdf } from '@/lib/pdf-parser';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const caseId = (formData.get('caseId') as string) || '';
    const uploadedBy = (formData.get('uploadedBy') as string) || null;
    const specifiedCategory = (formData.get('category') as string) || null;
    const runAi = formData.get('analyzeWithAi') !== 'false';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const accessible = await accessibleCase(caseId);
    if(file.size > 20*1024*1024) return NextResponse.json({error:'Reports must be under 20 MB'},{status:400});
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = file.name || `record-${Date.now()}.pdf`;
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `cases/${caseId}/${Date.now()}-${sanitizedFileName}`;

    // 1. Upload to Supabase Storage bucket 'case-vault'
    const { error: uploadError } = await supabaseAdmin.storage
      .from('case-vault')
      .upload(storagePath, buffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // 2. Generate time-limited signed URL (1 hour)
    const { data: signedData } = await supabaseAdmin.storage
      .from('case-vault')
      .createSignedUrl(storagePath, 3600);

    const signedUrl = signedData?.signedUrl || '';

    // 3. Extract text content for Groq AI Document Pre-Organizer
    let extractedText = '';
    const lowerName = fileName.toLowerCase();

    if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        extractedText = await extractTextFromPdf(buffer);
      } catch (err) {
        console.warn('PDF extraction failed:', err);
      }
    } else if (
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.json') ||
      file.type.startsWith('text/')
    ) {
      extractedText = buffer.toString('utf-8');
    }

    // If text extraction yielded very little or it's an image, provide a descriptive string
    if (!extractedText || extractedText.trim().length < 20) {
      extractedText = `Medical Record File: ${fileName} (${(file.size / 1024).toFixed(1)} KB, type: ${file.type || 'binary'}). Clinical review requested for international hospital quote preparation.`;
    }

    // 4. Run Groq AI Pre-Organizer Agent if requested
    let extraction: any = null;
    if (runAi) {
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
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Document File: ${fileName}\n\nDocument Text Content:\n"""\n${extractedText.slice(0, 10000)}\n"""`,
            },
          ],
          temperature: 0.1,
          response_format: { type: 'json_object' },
        });

        const responseText = completion.choices[0]?.message?.content || '{}';
        extraction = JSON.parse(responseText);
      } catch (aiErr) {
        console.warn('Groq extraction error:', aiErr);
        extraction = {
          document_category: specifiedCategory || 'imaging_report',
          extracted_condition: 'Clinical record under hospital evaluation',
          target_specialty: 'Multispecialty Care',
          clinical_parameters: [],
          suggested_procedures: [],
          missing_critical_records: ['Recent imaging & lab panels'],
          summary_paragraph: `Uploaded document ${fileName} (${(file.size / 1024).toFixed(1)} KB) queued for hospital specialist review.`,
          non_diagnostic_disclaimer:
            'This summary is an automated pre-organization tool for administrative coordination and does not constitute medical diagnosis or advice under the Indian Medical Council Regulations 2002.',
        };
      }
    }

    // 5. Determine category to store
    const docCategory =
      specifiedCategory ||
      (extraction?.document_category &&
      ['discharge_summary', 'imaging_report', 'pathology_lab', 'prescription'].includes(
        extraction.document_category
      )
        ? extraction.document_category
        : 'other');

    // 6. Persist into case_documents table
    const { data: newDoc, error: docErr } = await supabaseAdmin
      .from('case_documents')
      .insert({
        case_id: caseId,
        uploaded_by: accessible.patient_id,
        doc_category: docCategory,
        file_name: fileName,
        storage_path: storagePath,
        is_medical_sensitive: true,
      })
      .select()
      .single();

    if (docErr) {
      await supabaseAdmin.storage.from('case-vault').remove([storagePath]);
      return NextResponse.json({error:docErr.message},{status:500});
    }

    // 7. Audit Log
    try {
      await supabaseAdmin.from('audit_logs').insert({
        actor_id: uploadedBy || null,
        action: 'FILE_VAULT_UPLOADED',
        entity_type: 'case_documents',
        entity_id: newDoc?.id || caseId,
        metadata: {
          file_name: fileName,
          file_size: file.size,
          storage_path: storagePath,
          category: docCategory,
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
    });
  } catch (err: any) {
    console.error('Vault upload handler error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
