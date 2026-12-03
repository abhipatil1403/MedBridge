import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { groq, GROQ_MODELS } from '@/lib/groq';
import { extractTextFromPdf } from '@/lib/pdf-parser';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const patientName = (formData.get('patientName') as string) || 'International Patient';
    const patientEmail = (formData.get('patientEmail') as string) || 'patient@example.com';
    const patientPhone = (formData.get('patientPhone') as string) || '';
    const patientCountry = (formData.get('patientCountry') as string) || 'United Arab Emirates';
    const procedureName = (formData.get('procedureName') as string) || 'General Tertiary Procedure';
    const targetSpecialty = (formData.get('targetSpecialty') as string) || 'Cardiology';
    const hospitalId = (formData.get('hospitalId') as string) || null;
    const doctorId = (formData.get('doctorId') as string) || null;
    const tier = (formData.get('tier') as string) || 'Assisted';
    const notes = (formData.get('notes') as string) || '';
    const file = formData.get('file') as File | null;

    // 1. Resolve or create user profile for patient
    let patientId: string = '';
    const { data: existingUser } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', patientEmail)
      .maybeSingle();

    if (existingUser) {
      patientId = existingUser.id;
    } else {
      // Find default patient or create guest profile
      const { data: demoPatient } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('email', 'amara@demo.medbridge.in')
        .maybeSingle();

      if (demoPatient) {
        patientId = demoPatient.id;
      } else {
        const guestId = crypto.randomUUID();
        const { data: newUser } = await supabaseAdmin
          .from('user_profiles')
          .insert({
            id: guestId,
            full_name: patientName,
            email: patientEmail,
            phone: patientPhone || null,
            country: patientCountry,
            role: 'patient',
            preferred_language: 'English',
            is_active: true,
          })
          .select('id')
          .single();
        patientId = newUser?.id || guestId;
      }
    }

    // 2. Resolve default coordinator (Priya Sharma)
    const { data: coordinator } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', 'priya.ops@medbridge.in')
      .maybeSingle();

    const coordinatorId = coordinator?.id || null;

    // 3. Generate Case Number
    const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Create Case in database
    const { data: createdCase, error: caseErr } = await supabaseAdmin
      .from('cases')
      .insert({
        case_number: caseNumber,
        patient_id: patientId,
        assigned_coordinator_id: coordinatorId,
        stage: '1_new_inquiry',
        tier: tier as any,
        entry_channel: 'quote_form',
        condition_summary: `Free Quote Request for ${procedureName}. Patient: ${patientName} (${patientCountry}). Notes: ${notes || 'Requested hospital options, package estimates, and visa letter.'}`,
        target_specialty: targetSpecialty,
        preferred_cities: ['Delhi NCR', 'Mumbai'],
        preferred_language: 'English',
        urgency_level: 'routine',
        shortlisted_hospital_ids: hospitalId ? [hospitalId] : [],
        shortlisted_doctor_ids: doctorId ? [doctorId] : [],
        visa_invitation_status: 'not_requested',
        emergency_flagged: false,
        passport_country: patientCountry,
      })
      .select('*')
      .single();

    if (caseErr || !createdCase) {
      console.error('Case creation error:', caseErr);
      return NextResponse.json({ error: caseErr?.message || 'Failed to create case' }, { status: 500 });
    }

    const caseId = createdCase.id;

    // 5. If hospitalId provided, create Quote Request for hospital IPD desk
    if (hospitalId) {
      try {
        await supabaseAdmin.from('quote_requests').insert({
          case_id: caseId,
          hospital_id: hospitalId,
          preferred_doctor_id: doctorId || null,
          requested_by_coordinator_id: coordinatorId,
          status: 'pending',
          clinical_summary: `Direct Patient Quote Request for ${procedureName}. Notes: ${notes}`,
          deadline_at: new Date(Date.now() + 86400000 * 2).toISOString(),
        });
      } catch (rfqErr) {
        console.warn('Quote request insertion warning:', rfqErr);
      }
    }

    // 6. Handle Medical Report / Scan File Upload if provided
    let documentAnalysis: any = null;
    let uploadedDocId: string | null = null;

    if (file && file.size > 0) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileName = file.name || `medical-scan-${Date.now()}.pdf`;
        const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `cases/${caseId}/${Date.now()}-${sanitizedFileName}`;

        // Upload to Supabase Storage bucket 'case-vault'
        const { error: uploadError } = await supabaseAdmin.storage
          .from('case-vault')
          .upload(storagePath, buffer, {
            contentType: file.type || 'application/octet-stream',
            upsert: true,
          });

        if (!uploadError) {
          // Extract text if PDF or text
          let extractedText = '';
          const lowerName = fileName.toLowerCase();
          if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
            try {
              extractedText = await extractTextFromPdf(buffer);
            } catch (pdfErr) {
              console.warn('PDF parse warning:', pdfErr);
            }
          }

          if (!extractedText || extractedText.trim().length < 20) {
            extractedText = `Medical Record / Scan: ${fileName} (${(file.size / 1024).toFixed(1)} KB). Patient requested formal hospital estimate for ${procedureName}.`;
          }

          // Run Groq AI Pre-Organizer Agent
          try {
            const systemPrompt = `You are the MedBridge India Document Pre-Organizer Agent (PRD BOT-8).
Extract structured clinical parameters and procedure targets for the hospital quote desk.
Output valid JSON:
{
  "document_category": "discharge_summary" | "imaging_report" | "pathology_lab" | "prescription" | "other",
  "extracted_condition": "string",
  "target_specialty": "string",
  "clinical_parameters": [{ "metric": "string", "value": "string", "interpretation": "string" }],
  "suggested_procedures": ["string"],
  "summary_paragraph": "A clear, factual 2-3 sentence administrative summary.",
  "non_diagnostic_disclaimer": "This summary is an automated pre-organization tool for administrative coordination under Indian Medical Council Regulations 2002."
}`;

            const completion = await groq.chat.completions.create({
              model: GROQ_MODELS.REASONING_AGENT,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: `File: ${fileName}\n\nExtracted Content:\n${extractedText.slice(0, 4000)}` },
              ],
              temperature: 0.1,
              response_format: { type: 'json_object' },
            });

            const content = completion.choices[0]?.message?.content || '{}';
            documentAnalysis = JSON.parse(content);
          } catch (aiErr) {
            console.warn('Groq document analysis warning:', aiErr);
            documentAnalysis = {
              document_category: 'discharge_summary',
              extracted_condition: procedureName,
              target_specialty: targetSpecialty,
              summary_paragraph: `Uploaded clinical record ${fileName} attached for hospital evaluation.`,
            };
          }

          // Insert into case_documents
          const { data: docRecord } = await supabaseAdmin.from('case_documents').insert({
            case_id: caseId,
            uploaded_by: patientId,
            file_name: fileName,
            file_size_bytes: file.size,
            file_type: file.type || 'application/octet-stream',
            storage_path: storagePath,
            category: documentAnalysis?.document_category || 'discharge_summary',
            extracted_condition: documentAnalysis?.extracted_condition || procedureName,
            target_specialty: documentAnalysis?.target_specialty || targetSpecialty,
            clinical_parameters: documentAnalysis?.clinical_parameters || [],
            suggested_procedures: documentAnalysis?.suggested_procedures || [procedureName],
            summary_paragraph: documentAnalysis?.summary_paragraph || 'Attached clinical report.',
          }).select('id').single();

          uploadedDocId = docRecord?.id || null;
        }
      } catch (fileErr) {
        console.error('File processing error:', fileErr);
      }
    }

    // 7. Insert Notification for Coordinator
    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: coordinatorId,
        title: `New Inquiry: ${procedureName}`,
        message: `${patientName} (${patientCountry}) requested a quote. Case ${caseNumber} created.${file ? ' Medical report attached.' : ''}`,
        link: `/ops/cases/${caseId}`,
        notification_type: 'case_inquiry',
        is_read: false,
      });
    } catch (notifErr) {
      console.warn('Notification warning:', notifErr);
    }

    return NextResponse.json({
      success: true,
      caseNumber,
      caseId,
      documentAnalysis,
      uploadedDocId,
      message: `Inquiry registered successfully. Case ${caseNumber} assigned to Senior Care Coordinator Priya Sharma.`,
    });
  } catch (error: any) {
    console.error('Free quote endpoint error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
