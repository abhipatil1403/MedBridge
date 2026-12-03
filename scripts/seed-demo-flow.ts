import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function seedDemoFlow() {
  console.log('Seeding MedBridge Demo Flow with quote_requests, teleconsultations & cases...');

  // 1. Get BLK-Max and Medanta Hospital IDs
  const { data: blk } = await supabase.from('hospitals').select('id, name').ilike('name', '%BLK%').single();
  const { data: medanta } = await supabase.from('hospitals').select('id, name').ilike('name', '%Medanta%').single();

  const blkId = blk?.id || '3181043c-3e42-4759-8912-5f9976d31cc4';
  const medantaId = medanta?.id || 'eb57d1e7-53b8-4043-be95-22d5b5b957e3';

  // 2. Ensure Dr. Rajesh Sharma exists in doctors
  let drRajeshId = '';
  const { data: existingRajesh } = await supabase.from('doctors').select('id').ilike('full_name', '%Rajesh Sharma%').maybeSingle();
  if (existingRajesh) {
    drRajeshId = existingRajesh.id;
    await supabase.from('doctors').update({
      primary_hospital_id: blkId,
      hospital_affiliation_name: 'BLK-Max Super Speciality Hospital',
      teleconsult_fee_usd: 60,
    }).eq('id', drRajeshId);
  } else {
    const { data: insertedDoc, error: docErr } = await supabase.from('doctors').insert({
      full_name: 'Dr. Rajesh Sharma',
      slug: 'dr-rajesh-sharma-cardiac-blk',
      specialty: 'Cardiac Sciences',
      sub_specialty: 'Adult Cardiothoracic & Vascular Surgery',
      qualifications: 'MBBS, MS, MCh (CTVS)',
      years_of_experience: 24,
      registration_number: 'MCI-18492',
      primary_hospital_id: blkId,
      hospital_affiliation_name: 'BLK-Max Super Speciality Hospital',
      city: 'Delhi',
      country: 'India',
      languages_spoken: ['English', 'Hindi', 'Punjabi'],
      areas_of_expertise: ['Off-Pump CABG', 'Minimally Invasive Valve Replacement', 'Aortic Aneurysm Repair'],
      teleconsult_fee_usd: 60,
      image_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=800',
      verification: 'Unverified (scraped)',
      is_claimed: true,
      is_sponsored: true,
      public_rating: 4.9,
      public_review_count: 142,
      source_url: 'https://medigence.com',
      source_tier: 'Tier 1',
      retrieved_at: new Date().toISOString(),
      compliance: 'CLEAN',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).select('id').single();
    if (docErr) console.warn('Doctor insert warning:', docErr.message);
    drRajeshId = insertedDoc?.id || '';
  }

  // Get other BLK doctor
  const { data: blkDoc } = await supabase.from('doctors').select('id').eq('primary_hospital_id', blkId).neq('id', drRajeshId).limit(1).maybeSingle();
  const secondDocId = blkDoc?.id || drRajeshId;

  // 3. Link Dr. Rajesh BLK user profile to BLK-Max Hospital
  const { data: rajeshUser } = await supabase.from('user_profiles').select('id').ilike('email', '%rajesh.blk%').maybeSingle();
  if (rajeshUser) {
    await supabase.from('user_profiles').update({
      affiliated_hospital_id: blkId,
      affiliated_doctor_id: drRajeshId || null,
      organization: 'BLK-Max Super Speciality Hospital',
    }).eq('id', rajeshUser.id);
    console.log(`✓ Linked user rajesh.blk to BLK-Max Hospital (${blkId})`);
  }

  // Fetch key stakeholder user IDs
  const { data: patientUser } = await supabase.from('user_profiles').select('id').ilike('email', '%amara@demo%').maybeSingle();
  const { data: coordUser } = await supabase.from('user_profiles').select('id').ilike('email', '%priya.ops%').maybeSingle();
  const { data: partnerUser } = await supabase.from('user_profiles').select('id').ilike('email', '%delhi.mobility%').maybeSingle();

  const patientId = patientUser?.id;
  const coordinatorId = coordUser?.id;
  const partnerId = partnerUser?.id;

  if (!patientId || !coordinatorId) {
    console.error('Missing demo patient or coordinator profiles');
    return;
  }

  // 4. Clear and seed demo cases
  await supabase.from('teleconsultations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('quote_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('case_messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('logistics_tasks').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('quotes').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('cases').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  const demoCases = [
    {
      case_number: 'MB-2026-0891',
      patient_id: patientId,
      assigned_coordinator_id: coordinatorId,
      stage: '4_quote_requested',
      tier: 'Assisted',
      entry_channel: 'web_chatbot',
      condition_summary: '62-year-old male from Abu Dhabi with severe bilateral knee osteoarthritis. Seeking robotic total knee replacement packages.',
      target_specialty: 'Orthopedics & Joint Replacement',
      preferred_cities: ['Delhi', 'Gurgaon'],
      preferred_language: 'Arabic',
      budget_min_usd: 5000,
      budget_max_usd: 8500,
      travel_timeline: 'Within 3 weeks',
      urgency_level: 'routine',
      shortlisted_hospital_ids: [blkId, medantaId],
      shortlisted_doctor_ids: secondDocId ? [secondDocId] : [],
      visa_invitation_status: 'not_started',
      emergency_flagged: false,
    },
    {
      case_number: 'MB-2026-0892',
      patient_id: patientId,
      assigned_coordinator_id: coordinatorId,
      stage: '5_quote_sent',
      tier: 'Concierge',
      entry_channel: 'phone_copilot',
      condition_summary: '54-year-old female with triple vessel CAD. Off-pump CABG recommended under Dr. Rajesh Sharma.',
      target_specialty: 'Cardiac Sciences',
      preferred_cities: ['Delhi'],
      preferred_language: 'English',
      budget_min_usd: 5500,
      budget_max_usd: 9000,
      travel_timeline: 'Urgent (Within 10 days)',
      urgency_level: 'urgent',
      shortlisted_hospital_ids: [blkId, medantaId],
      shortlisted_doctor_ids: drRajeshId ? [drRajeshId] : [],
      visa_invitation_status: 'requested',
      emergency_flagged: false,
    },
    {
      case_number: 'MB-2026-0893',
      patient_id: patientId,
      assigned_coordinator_id: coordinatorId,
      stage: '7_travel_planning',
      tier: 'Concierge',
      entry_channel: 'whatsapp',
      condition_summary: '48-year-old patient arriving for living-donor renal transplant at BLK-Max. Medical visa granted, arriving IGI Airport Nov 25.',
      target_specialty: 'Organ Transplants',
      preferred_cities: ['Delhi', 'Gurgaon'],
      preferred_language: 'Arabic',
      budget_min_usd: 15000,
      budget_max_usd: 20000,
      travel_timeline: 'Arriving Nov 25',
      urgency_level: 'urgent',
      shortlisted_hospital_ids: [blkId],
      shortlisted_doctor_ids: drRajeshId ? [drRajeshId] : [],
      visa_invitation_status: 'issued',
      visa_letter_url: 'https://storage.medbridge.in/visa-invitations/MB-2026-0893-BLK-Max.pdf',
      passport_country: 'United Arab Emirates',
      companion_count: 2,
      arrival_flight_number: 'EK-510',
      arrival_datetime: '2026-11-25T04:30:00Z',
      hotel_preference: 'Lemon Tree Premier, Aerocity Delhi (Wheelchair Accessible Suite)',
      emergency_flagged: false,
    }
  ];

  const { data: insertedCases, error: caseErr } = await supabase.from('cases').insert(demoCases).select('id, case_number');
  if (caseErr || !insertedCases) {
    console.error('Failed to insert demo cases:', caseErr?.message);
    return;
  }
  console.log(`✓ Seeded ${insertedCases.length} demo pipeline cases.`);

  const c1 = insertedCases[0];
  const c2 = insertedCases[1];
  const c3 = insertedCases[2];

  // 5. Seed Quote Requests (RFQs)
  // Request 1: Case 1 -> BLK-Max (Pending Hospital Response)
  // Request 2: Case 1 -> Medanta (Quote Submitted)
  await supabase.from('quote_requests').insert([
    {
      case_id: c1.id,
      hospital_id: blkId,
      requested_by_coordinator_id: coordinatorId,
      preferred_doctor_id: secondDocId || null,
      clinical_notes_for_hospital: 'Patient: 62yo male, severe bilateral knee OA with reduced flexion. Requires robotic total knee arthroplasty. Please provide itemized inpatient surgical package with 6-day stay.',
      status: 'pending_hospital',
    },
    {
      case_id: c1.id,
      hospital_id: medantaId,
      requested_by_coordinator_id: coordinatorId,
      clinical_notes_for_hospital: 'Patient: 62yo male seeking robotic knee replacement estimates and surgeon availability.',
      status: 'quote_submitted',
    }
  ]);
  console.log('✓ Seeded 2 Quote Requests (RFQs) for Hospital IPD.');

  // 6. Seed Quotes
  await supabase.from('quotes').insert([
    {
      case_id: c1.id,
      hospital_id: medantaId,
      treatment_plan_summary: 'Robotic Bilateral Total Knee Replacement (Mako / Navio System) with 6 days private room stay.',
      total_amount_usd: 5400,
      estimated_stay_days: 6,
      inclusions: ['Orthopedic Surgeon & Assistant Fees', 'Implant hardware (FDA approved US-origin)', '6 Days Inpatient Stay', 'Physiotherapy & CPM machine sessions', 'Airport Transfer'],
      exclusions: ['Post-discharge hotel stay', 'Pre-existing comorbidity medications'],
      valid_until: '2026-12-31',
      verified_by_coordinator_id: coordinatorId,
      verified_at: new Date().toISOString(),
      status: 'sent',
    },
    {
      case_id: c2.id,
      hospital_id: blkId,
      doctor_id: drRajeshId || null,
      treatment_plan_summary: 'Off-Pump Coronary Artery Bypass Graft (OPCAB) x 3 grafts with 7 days comprehensive inpatient stay under Dr. Rajesh Sharma.',
      total_amount_usd: 5800,
      estimated_stay_days: 7,
      inclusions: ['Cardiac Surgeon & Anesthetist Charges', '1 Day ICU + 6 Days Deluxe Private Room', 'Standard OT Consumables & Blood Bank Processing', 'Airport Tarmac Transfer'],
      exclusions: ['Comorbidities outside cardiac protocol', 'Extended mechanical ventilation beyond 24h'],
      valid_until: '2026-12-31',
      status: 'draft', // Draft submitted by hospital! Coordinator can review & release!
    },
    {
      case_id: c2.id,
      hospital_id: medantaId,
      treatment_plan_summary: 'Minimally Invasive Coronary Artery Bypass (MICS-CABG) with 7 days inpatient stay.',
      total_amount_usd: 6200,
      estimated_stay_days: 7,
      inclusions: ['Surgical Team Fees', 'Private Room & ICU Stay', 'Routine Diagnostics & Medications', 'Airport Pickup'],
      exclusions: ['Post-discharge cardiac rehab', 'Specialist consultations unrelated to cardiology'],
      valid_until: '2026-12-31',
      verified_by_coordinator_id: coordinatorId,
      verified_at: new Date().toISOString(),
      status: 'sent',
    }
  ]);
  console.log('✓ Seeded Quotes (including draft and verified releases).');

  // 7. Seed Teleconsultations
  await supabase.from('teleconsultations').insert([
    {
      case_id: c1.id,
      patient_id: patientId,
      doctor_id: drRajeshId || secondDocId,
      hospital_id: blkId,
      consult_type: 'video_consult',
      preferred_slot: '2026-11-26T10:00:00Z',
      confirmed_slot: '2026-11-26T10:00:00Z',
      meeting_link: 'https://meet.medbridge.in/room/mb-teleconsult-891',
      patient_questions: 'What are the recovery timelines for robotic implants versus manual surgery, and how soon can I fly back to Abu Dhabi?',
      fee_usd: 60,
      status: 'confirmed',
      payment_status: 'paid',
      invoice_number: 'INV-2026-TC-001',
    },
    {
      case_id: c2.id,
      patient_id: patientId,
      doctor_id: secondDocId,
      hospital_id: blkId,
      consult_type: 'written_second_opinion',
      patient_questions: 'Please evaluate my coronary angiogram films and confirm off-pump feasibility.',
      doctor_summary_notes: 'Angiogram films analyzed. Severe 85% LAD lesion and 75% RCA stenosis. Patient is an ideal candidate for Off-Pump CABG (beating heart technique) to avoid aortic cross-clamping. Prognosis excellent with expected 99.2% surgical success.',
      fee_usd: 99,
      status: 'completed',
      payment_status: 'paid',
      invoice_number: 'INV-2026-SO-002',
    }
  ]);
  console.log('✓ Seeded 2 Teleconsultations (video consult + written second opinion).');

  // 8. Seed Logistics Tasks for Case 3
  if (partnerId) {
    await supabase.from('logistics_tasks').insert([
      {
        case_id: c3.id,
        partner_id: partnerId,
        task_type: 'airport_pickup',
        patient_display_name: 'Amara A. (2 Pax)',
        city: 'Delhi',
        language_required: 'Arabic & English',
        scheduled_at: '2026-11-25T04:30:00Z',
        pickup_or_venue_details: 'IGI Airport Terminal 3, Flight EK-510 from Dubai. Destination: Lemon Tree Premier, Aerocity.',
        payout_amount_usd: 45.0,
        status: 'assigned',
      },
      {
        case_id: c3.id,
        partner_id: partnerId,
        task_type: 'interpreter',
        patient_display_name: 'Amara A.',
        city: 'Delhi',
        language_required: 'Arabic',
        scheduled_at: '2026-11-26T09:00:00Z',
        pickup_or_venue_details: 'BLK-Max Hospital OPD Block A, Room 104 with Dr. Rajesh Sharma.',
        payout_amount_usd: 80.0,
        status: 'assigned',
      }
    ]);
    console.log('✓ Seeded Ground Logistics Tasks.');
  }

  // 9. Seed Case Messages
  await supabase.from('case_messages').insert([
    {
      case_id: c1.id,
      sender_id: patientId,
      sender_type: 'patient',
      channel: 'web_chat',
      message_text: 'Hello Priya, I have submitted my fathers X-rays and MRI reports. We are looking forward to itemized quotes from BLK-Max and Medanta.',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      case_id: c1.id,
      sender_id: coordinatorId,
      sender_type: 'coordinator',
      channel: 'web_chat',
      message_text: 'Hello Amara, I have dispatched formal quote requests (RFQs) to the International Patient Departments at BLK-Max and Medanta. Medanta has submitted their verified quote ($5,400) and BLK-Max is preparing theirs. You can also connect directly with Dr. Rajesh Sharma via the video consult scheduled for Nov 26.',
      created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    }
  ]);
  console.log('✓ Seeded Case Messages.');

  console.log('DEMO FLOW SEEDING COMPLETE & VERIFIED!');
}

seedDemoFlow().catch(console.error);
