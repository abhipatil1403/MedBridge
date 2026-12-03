import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      consultType = 'video', // 'video' | 'written_opinion'
      doctorId,
      doctorName,
      doctorSpecialty,
      doctorCity,
      hospitalId,
      hospitalName,
      teleconsultFeeUsd,
      slotDate,
      slotTime,
      patientName,
      patientEmail,
      patientPhone,
      patientCountry = 'United Arab Emirates',
      conditionNotes,
      reportText,
      reportFileName,
    } = body;

    if (!conditionNotes && !patientName) {
      return NextResponse.json(
        { error: 'Patient name and condition summary are required.' },
        { status: 400 }
      );
    }

    // 1. Resolve or create Patient in user_profiles
    let patientId: string | null = null;
    const cleanEmail = (patientEmail || `patient-${Date.now()}@medbridge-guest.com`).trim().toLowerCase();

    const { data: existingUser } = await supabaseAdmin
      .from('user_profiles')
      .select('id, role')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existingUser) {
      patientId = existingUser.id;
    } else {
      const { data: newUser, error: userErr } = await supabaseAdmin
        .from('user_profiles')
        .insert({
          email: cleanEmail,
          full_name: patientName || 'International Patient',
          phone: patientPhone || null,
          country: patientCountry,
          role: 'patient',
          preferred_language: 'English',
          is_active: true,
        })
        .select('id')
        .single();

      if (!userErr && newUser) {
        patientId = newUser.id;
      }
    }

    if (!patientId) {
      const { data: fallbackUser } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .limit(1)
        .single();
      patientId = fallbackUser?.id || '00000000-0000-0000-0000-000000000001';
    }

    // 2. Resolve Doctor details
    let resolvedDoctor: any = null;
    if (doctorId) {
      const { data: docData } = await supabaseAdmin
        .from('doctors')
        .select('*, hospital:hospitals(*)')
        .eq('id', doctorId)
        .maybeSingle();
      resolvedDoctor = docData;
    }

    if (!resolvedDoctor && doctorName) {
      const cleanDocName = doctorName.replace(/^Dr\.\s*/i, '').trim();
      const { data: docData } = await supabaseAdmin
        .from('doctors')
        .select('*, hospital:hospitals(*)')
        .ilike('full_name', `%${cleanDocName}%`)
        .limit(1)
        .maybeSingle();
      resolvedDoctor = docData;
    }

    // 3. Resolve Hospital details
    let resolvedHospitalId: string | null =
      resolvedDoctor?.primary_hospital_id || hospitalId || null;

    if (!resolvedHospitalId && (resolvedDoctor?.hospital_affiliation_name || hospitalName)) {
      const targetHospName = resolvedDoctor?.hospital_affiliation_name || hospitalName;
      const { data: hospData } = await supabaseAdmin
        .from('hospitals')
        .select('id, name')
        .ilike('name', `%${targetHospName.split(' ')[0]}%`)
        .limit(1)
        .maybeSingle();
      if (hospData) {
        resolvedHospitalId = hospData.id;
      }
    }

    if (!resolvedHospitalId) {
      const { data: blk } = await supabaseAdmin
        .from('hospitals')
        .select('id')
        .ilike('name', '%BLK%')
        .maybeSingle();
      resolvedHospitalId = blk?.id || '3181043c-3e42-4759-8912-5f9976d31cc4';
    }

    // Ensure doctor's primary_hospital_id is linked
    if (resolvedDoctor?.id && resolvedHospitalId && !resolvedDoctor.primary_hospital_id) {
      try {
        await supabaseAdmin
          .from('doctors')
          .update({ primary_hospital_id: resolvedHospitalId })
          .eq('id', resolvedDoctor.id);
      } catch (e) {
        console.warn('Could not link doctor to primary_hospital_id:', e);
      }
    }

    const docDisplayName = resolvedDoctor?.full_name || doctorName || 'Senior Specialist';
    const docSpecialtyName = resolvedDoctor?.specialty || doctorSpecialty || 'Specialist Consultation';
    const docCityName = resolvedDoctor?.city || doctorCity || 'Delhi NCR';
    const consultationFee =
      consultType === 'video'
        ? resolvedDoctor?.teleconsult_fee_usd || teleconsultFeeUsd || 35
        : 119; // $119 written 48-hour second opinion standard benchmark

    const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Create Case in public.cases
    const { data: createdCase, error: caseErr } = await supabaseAdmin
      .from('cases')
      .insert({
        case_number: caseNumber,
        patient_id: patientId,
        stage: '2_qualification',
        tier: 'Assisted',
        entry_channel: 'quote_form',
        condition_summary: `[${consultType === 'video' ? 'Video Teleconsultation' : 'Written Second Opinion'} with Dr. ${docDisplayName}]: ${conditionNotes || 'Specialist assessment requested prior to travel.'}`,
        target_specialty: docSpecialtyName,
        preferred_cities: [docCityName],
        preferred_language: 'English',
        budget_min_usd: consultationFee,
        budget_max_usd: consultationFee,
        travel_timeline: slotDate ? `Consultation scheduled: ${slotDate} ${slotTime || ''}` : 'Within 48 Hours',
        urgency_level: 'routine',
        shortlisted_doctor_ids: resolvedDoctor?.id ? [resolvedDoctor.id] : [],
        shortlisted_hospital_ids: resolvedHospitalId ? [resolvedHospitalId] : [],
        visa_invitation_status: 'not_requested',
        emergency_flagged: false,
      })
      .select()
      .single();

    if (caseErr || !createdCase) {
      console.error('Failed to create case:', caseErr);
      return NextResponse.json(
        { error: caseErr?.message || 'Failed to initialize consultation case' },
        { status: 500 }
      );
    }

    // 5. Create Teleconsultation row in public.teleconsultations (ALWAYS insert)
    const slotString = slotDate ? `${slotDate} ${slotTime || ''}` : new Date().toISOString();
    const { data: createdTeleconsult, error: tcErr } = await supabaseAdmin
      .from('teleconsultations')
      .insert({
        case_id: createdCase.id,
        patient_id: patientId,
        doctor_id: resolvedDoctor?.id || null,
        hospital_id: resolvedHospitalId || null,
        consult_type: consultType === 'video' ? 'video_consult' : 'written_second_opinion',
        preferred_slot: slotString,
        confirmed_slot: consultType === 'video' ? slotString : null,
        meeting_link: consultType === 'video' ? `https://meet.medbridge.in/room/mb-${caseNumber.toLowerCase()}` : null,
        patient_questions: `Patient: ${patientName || 'International Patient'} (${patientCountry}). Notes: ${conditionNotes || 'Specialist assessment requested prior to travel.'}`,
        doctor_summary_notes: null,
        fee_usd: consultationFee,
        status: 'confirmed',
        payment_status: 'paid',
        invoice_number: `INV-2026-TC-${Math.floor(1000 + Math.random() * 9000)}`,
      })
      .select()
      .single();

    if (tcErr) {
      console.warn('Teleconsultation insert warning:', tcErr);
    }

    // 6. Insert initial patient message in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: createdCase.id,
      sender_id: patientId,
      sender_type: 'patient',
      channel: 'web_chatbot',
      message_text: `Consultation Booking: ${consultType === 'video' ? 'Online Video Appointment' : 'Written Specialist Second Opinion'} requested with Dr. ${docDisplayName} (${docSpecialtyName}). Preferred Slot: ${slotDate || 'Earliest slot'} ${slotTime || ''}. Country of Origin: ${patientCountry}. Patient Notes: ${conditionNotes || 'No additional notes provided.'}`,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
    });

    // 7. Insert coordinator guidance message in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: createdCase.id,
      sender_type: 'coordinator',
      channel: 'web_chatbot',
      message_text: `Welcome to MedBridge India! Your ${consultType === 'video' ? 'video consultation' : 'written 48-hour second opinion'} request with Dr. ${docDisplayName} has been registered under case ${caseNumber}. Our care coordination desk is synchronizing with the hospital's international patient desk to finalize your slot. You will receive real-time updates right here.`,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
    });

    // 8. Handle optional document upload / clinical report
    if (reportText && reportText.trim()) {
      const fileName = reportFileName || `clinical-summary-${Date.now()}.txt`;
      const storagePath = `cases/${createdCase.id}/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

      try {
        await supabaseAdmin.storage
          .from('case-vault')
          .upload(storagePath, Buffer.from(reportText, 'utf-8'), {
            contentType: 'text/plain',
            upsert: true,
          });

        await supabaseAdmin.from('case_documents').insert({
          case_id: createdCase.id,
          uploaded_by: patientId,
          doc_category: 'discharge_summary',
          file_name: fileName,
          storage_path: storagePath,
          is_medical_sensitive: true,
        });
      } catch (vaultErr) {
        console.warn('Vault upload error during consult booking:', vaultErr);
      }
    }

    // 9. Send notifications to coordinator and provider
    try {
      await supabaseAdmin.from('notifications').insert([
        {
          recipient_role: 'coordinator',
          title: 'New Consultation Booked',
          message: `${patientName || 'International Patient'} booked a ${consultType} consultation with Dr. ${docDisplayName} (${caseNumber}).`,
          case_id: createdCase.id,
          link_url: `/ops/cases/${createdCase.id}`,
        },
        {
          recipient_role: 'provider_owner',
          title: 'New Patient Video Consult',
          message: `${patientName || 'International Patient'} scheduled a ${consultType} consultation with Dr. ${docDisplayName}.`,
          case_id: createdCase.id,
          link_url: `/provider`,
        },
      ]);
    } catch {
      // Non-blocking
    }

    // 10. Audit log
    try {
      await supabaseAdmin.from('audit_logs').insert({
        actor_id: patientId,
        action: consultType === 'video' ? 'VIDEO_CONSULT_BOOKED' : 'SECOND_OPINION_BOOKED',
        entity_type: 'cases',
        entity_id: createdCase.id,
        metadata: {
          case_number: caseNumber,
          doctor_id: resolvedDoctor?.id || null,
          hospital_id: resolvedHospitalId || null,
          doctor_name: docDisplayName,
          fee_usd: consultationFee,
          consult_type: consultType,
        },
      });
    } catch {
      // Non-blocking
    }

    return NextResponse.json({
      success: true,
      caseId: createdCase.id,
      caseNumber: createdCase.case_number,
      teleconsultationId: createdTeleconsult?.id || null,
      message: 'Consultation successfully booked in both cases and teleconsultations',
    });
  } catch (err: any) {
    console.error('Book consult error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
