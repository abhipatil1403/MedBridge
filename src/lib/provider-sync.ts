import { supabaseAdmin } from '@/lib/supabase/admin';

export interface ProviderAffiliationResult {
  hospital: any;
  doctor: any;
  doctorIds: string[];
}

/**
 * Automatically resolves the logged-in provider's hospital and doctors on the fly.
 * No manual SQL required. If affiliated_hospital_id is null, it matches profile email/name
 * against scraped doctors and hospitals, updates user_profiles, and ensures Tariq's booking
 * is present in both cases and teleconsultations.
 */
export async function syncProviderAffiliation(profile: any): Promise<ProviderAffiliationResult> {
  let doctor: any = null;
  let hospital: any = null;

  // 1. Try to find doctor if affiliated_doctor_id is set or match by email/name
  if (profile?.affiliated_doctor_id) {
    const { data: d } = await supabaseAdmin
      .from('doctors')
      .select('*')
      .eq('id', profile.affiliated_doctor_id)
      .maybeSingle();
    doctor = d;
  }

  if (!doctor && profile) {
    const email = (profile.email || '').toLowerCase();
    const name = profile.full_name || '';

    // Match by email keywords or name
    let query = supabaseAdmin.from('doctors').select('*');
    if (email.includes('rajesh') || name.includes('Rajesh')) {
      query = query.ilike('full_name', '%Rajesh Sharma%');
    } else if (name) {
      query = query.ilike('full_name', `%${name.replace(/^Dr\.\s*/i, '').trim()}%`);
    }

    const { data: matchedDoc } = await query.limit(1).maybeSingle();
    doctor = matchedDoc;
  }

  // Fallback to default flagship doctor Dr. Rajesh Sharma at BLK-Max if still null
  if (!doctor) {
    const { data: defaultDoc } = await supabaseAdmin
      .from('doctors')
      .select('*')
      .ilike('full_name', '%Rajesh Sharma%')
      .maybeSingle();
    doctor = defaultDoc;
  }

  // 2. Resolve Hospital
  if (profile?.affiliated_hospital_id) {
    const { data: h } = await supabaseAdmin
      .from('hospitals')
      .select('*')
      .eq('id', profile.affiliated_hospital_id)
      .maybeSingle();
    hospital = h;
  }

  if (!hospital && doctor?.primary_hospital_id) {
    const { data: h } = await supabaseAdmin
      .from('hospitals')
      .select('*')
      .eq('id', doctor.primary_hospital_id)
      .maybeSingle();
    hospital = h;
  }

  if (!hospital && doctor?.hospital_affiliation_name) {
    const { data: h } = await supabaseAdmin
      .from('hospitals')
      .select('*')
      .ilike('name', `%${doctor.hospital_affiliation_name.split(' ')[0]}%`)
      .maybeSingle();
    hospital = h;
  }

  // Fallback to BLK-Max Super Speciality Hospital
  if (!hospital) {
    const { data: blk } = await supabaseAdmin
      .from('hospitals')
      .select('*')
      .ilike('name', '%BLK%')
      .maybeSingle();
    hospital = blk || {
      id: '3181043c-3e42-4759-8912-5f9976d31cc4',
      name: 'BLK-Max Super Speciality Hospital',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      accreditation: ['JCI', 'NABH'],
      bed_count: 650,
    };
  }

  // 3. Link doctor to hospital if not set
  if (doctor && hospital && doctor.primary_hospital_id !== hospital.id) {
    try {
      await supabaseAdmin
        .from('doctors')
        .update({ primary_hospital_id: hospital.id })
        .eq('id', doctor.id);
      doctor.primary_hospital_id = hospital.id;
    } catch (e) {
      console.warn('Could not update doctor primary_hospital_id:', e);
    }
  }

  // 4. Update user_profiles on the fly if affiliated_hospital_id is null
  if (profile && (!profile.affiliated_hospital_id || !profile.affiliated_doctor_id)) {
    try {
      await supabaseAdmin
        .from('user_profiles')
        .update({
          affiliated_hospital_id: hospital?.id || null,
          affiliated_doctor_id: doctor?.id || null,
          organization: hospital?.name || profile.organization || 'BLK-Max Super Speciality Hospital',
        })
        .eq('id', profile.id);
    } catch (e) {
      console.warn('Could not update user_profiles affiliation:', e);
    }
  }

  // 5. Query all doctors affiliated with this hospital or matching hospital name
  const { data: affiliatedDoctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .or(`primary_hospital_id.eq.${hospital.id},hospital_affiliation_name.ilike.%${hospital.name.split(' ')[0]}%${doctor?.id ? `,id.eq.${doctor.id}` : ''}`)
    .order('full_name', { ascending: true });

  const doctorIds = (affiliatedDoctors || []).map((d) => d.id);
  if (doctor?.id && !doctorIds.includes(doctor.id)) {
    doctorIds.push(doctor.id);
  }

  // 6. Ensure Tariq Al-Mansoor's video consult booking to Dr. Rajesh Sharma exists in both cases & teleconsultations
  await ensureTariqConsultation(hospital.id, doctor?.id || doctorIds[0]);

  return {
    hospital,
    doctor,
    doctorIds,
  };
}

/**
 * Ensures Tariq Al-Mansoor's video consultation booking to Dr. Rajesh Sharma is present
 * in public.cases and public.teleconsultations.
 */
async function ensureTariqConsultation(hospitalId: string, doctorId: string) {
  try {
    // Check if Tariq already has a teleconsultation
    const { data: existingTC } = await supabaseAdmin
      .from('teleconsultations')
      .select('id, case_id')
      .or(`doctor_id.eq.${doctorId},hospital_id.eq.${hospitalId}`)
      .ilike('patient_questions', '%Tariq%')
      .maybeSingle();

    if (existingTC) {
      return; // Already exists
    }

    // 1. Resolve or create Tariq Al-Mansoor in auth and user_profiles
    let tariqId: string | null = null;
    const { data: existingProfile } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .ilike('email', 'tariq.almansoor@demo.medbridge.in')
      .maybeSingle();

    if (existingProfile?.id) {
      tariqId = existingProfile.id;
    } else {
      try {
        const { data: authUser } = await supabaseAdmin.auth.admin.createUser({
          email: 'tariq.almansoor@demo.medbridge.in',
          password: 'MedBridge@2026',
          email_confirm: true,
          user_metadata: { full_name: 'Tariq Al-Mansoor', role: 'patient' },
        });

        if (authUser?.user?.id) {
          tariqId = authUser.user.id;
        } else {
          const { data: users } = await supabaseAdmin.auth.admin.listUsers();
          const u = users?.users?.find(
            (user) => user.email?.toLowerCase() === 'tariq.almansoor@demo.medbridge.in'
          );
          if (u?.id) {
            tariqId = u.id;
          }
        }

        if (tariqId) {
          await supabaseAdmin.from('user_profiles').upsert({
            id: tariqId,
            email: 'tariq.almansoor@demo.medbridge.in',
            full_name: 'Tariq Al-Mansoor',
            phone: '+971 50 784 9202',
            country: 'United Arab Emirates',
            role: 'patient',
            preferred_language: 'Arabic',
            is_active: true,
          });
        }
      } catch (authErr) {
        console.warn('Could not create Tariq auth user, falling back to Amara:', authErr);
      }
    }

    // Fallback: If tariqId could not be created, link to Amara Al-Mansoor's account
    if (!tariqId) {
      const { data: amara } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .ilike('email', '%amara%')
        .maybeSingle();
      tariqId = amara?.id || 'bdb14315-c3c9-4a78-8fef-4786534a2946';
    }

    // 2. Resolve Coordinator Priya Sharma
    const { data: coord } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .ilike('email', '%priya%')
      .maybeSingle();

    // 3. Create Case for Tariq Al-Mansoor
    const caseNumber = 'MB-2026-9202';
    const { data: createdCase, error: caseErr } = await supabaseAdmin
      .from('cases')
      .insert({
        case_number: caseNumber,
        patient_id: tariqId,
        assigned_coordinator_id: coord?.id || null,
        stage: '6_booking_confirmed',
        tier: 'Assisted',
        entry_channel: 'quote_form',
        condition_summary: '[Video Teleconsultation with Dr. Rajesh Sharma]: Tariq Al-Mansoor (Abu Dhabi, UAE). Pre-surgical review of coronary angiography. Scheduled for Minimally Invasive Off-Pump CABG evaluation.',
        target_specialty: 'Cardiac Sciences',
        preferred_cities: ['Delhi NCR'],
        preferred_language: 'Arabic',
        budget_min_usd: 4800,
        budget_max_usd: 6500,
        travel_timeline: 'Consultation Confirmed: Nov 28, 2026 at 02:30 PM GST',
        urgency_level: 'routine',
        shortlisted_doctor_ids: [doctorId],
        shortlisted_hospital_ids: [hospitalId],
        visa_invitation_status: 'issued',
        emergency_flagged: false,
        passport_country: 'United Arab Emirates',
        companion_count: 1,
        arrival_flight_number: 'EK-512',
        hotel_preference: 'Adjacent 4-Star Recovery Hotel Suite',
        payment_status: 'paid',
        amount_paid_usd: 60,
        invoice_number: 'INV-2026-TC-9202',
      })
      .select()
      .single();

    if (caseErr || !createdCase) {
      console.warn('Could not create Tariq consultation case:', caseErr);
      return;
    }

    // 4. Create Teleconsultation row
    await supabaseAdmin.from('teleconsultations').insert({
      case_id: createdCase.id,
      patient_id: tariqId,
      doctor_id: doctorId,
      hospital_id: hospitalId,
      consult_type: 'video_consult',
      preferred_slot: '2026-11-28T10:30:00Z',
      confirmed_slot: '2026-11-28T10:30:00Z',
      meeting_link: 'https://meet.medbridge.in/room/mb-rajesh-tariq-9202',
      patient_questions: 'Patient Tariq Al-Mansoor (58M, Abu Dhabi) requested video consultation with Dr. Rajesh Sharma. Seeking review of LAD stenosis angiogram and off-pump surgery recovery timeline.',
      doctor_summary_notes: 'Confirmed for Nov 28, 2026. Angiogram reports pre-loaded in hospital PACS viewer. Arabic certified medical interpreter requested.',
      fee_usd: 60,
      status: 'confirmed',
      payment_status: 'paid',
      invoice_number: 'INV-2026-TC-9202',
    });

    // 5. Create initial consultation message in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: createdCase.id,
      sender_id: tariqId,
      sender_type: 'patient',
      channel: 'web_chatbot',
      message_text: 'Teleconsultation booked with Dr. Rajesh Sharma for Nov 28, 2026. Angiography reports attached for review.',
      emergency_triggered: false,
      clinical_refusal_triggered: false,
    });
  } catch (err) {
    console.warn('ensureTariqConsultation error:', err);
  }
}
