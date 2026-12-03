import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createNotification } from '@/lib/notifications';
import { logAuditEvent } from '@/lib/audit';

const EMERGENCY_KEYWORDS = [
  'chest pain',
  'heart attack',
  'cannot breathe',
  'shortness of breath',
  'heavy bleeding',
  'hemorrhage',
  'stroke',
  'unconscious',
  'seizure',
  'anaphylaxis',
  'emergency',
  'dying',
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, sender_name, message_text } = body;

    if (!phone || !message_text?.trim()) {
      return NextResponse.json(
        { error: 'phone and message_text are required fields' },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const cleanText = message_text.trim();
    const senderName = sender_name?.trim() || 'WhatsApp Patient';

    // 1. Emergency Screener (CASE-7 & Clinical Safety Rules)
    const lowerText = cleanText.toLowerCase();
    const isEmergency = EMERGENCY_KEYWORDS.some((kw) => lowerText.includes(kw));

    // 2. Search for existing patient user profile by phone (CASE-7 deduplication)
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    const last7 = digitsOnly.slice(-7);
    const last9 = digitsOnly.slice(-9);

    const { data: matchedProfiles } = await supabaseAdmin
      .from('user_profiles')
      .select('id, full_name, email, role')
      .or(`phone.ilike.%${last7}%,phone.ilike.%${last9}%,phone.ilike.%${cleanPhone}%`)
      .limit(2);

    let patientId = matchedProfiles?.[0]?.id || null;
    let existingCase: any = null;

    if (patientId) {
      // Find latest active case for this patient
      const { data: pCases } = await supabaseAdmin
        .from('cases')
        .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false })
        .limit(1);

      existingCase = pCases?.[0] || null;
    }

    // If no case found yet, search cases directly by condition_summary or guest phone
    if (!existingCase) {
      const { data: allRecentCases } = await supabaseAdmin
        .from('cases')
        .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
        .order('created_at', { ascending: false })
        .limit(5);

      // Check if any recent case matches
      existingCase = allRecentCases?.find((c) => {
        const pPhone = (c.patient as any)?.phone?.replace(/\D/g, '');
        return pPhone && (pPhone.includes(last7) || digitsOnly.includes(pPhone.slice(-7)));
      });
    }

    // SCENARIO A: Existing active case found -> Append to unified timeline
    if (existingCase) {
      const caseId = existingCase.id;

      // Update case activity & emergency flag
      await supabaseAdmin
        .from('cases')
        .update({
          last_activity_at: new Date().toISOString(),
          ...(isEmergency ? { emergency_flagged: true } : {}),
        })
        .eq('id', caseId);

      // Append message to case_messages
      const { data: insertedMsg, error: msgErr } = await supabaseAdmin
        .from('case_messages')
        .insert({
          case_id: caseId,
          sender_id: existingCase.patient_id,
          sender_type: 'patient',
          channel: 'whatsapp',
          message_text: cleanText,
          emergency_triggered: isEmergency,
          clinical_refusal_triggered: false,
          created_at: new Date().toISOString(),
        })
        .select('*')
        .single();

      if (msgErr) throw msgErr;

      // Notify assigned coordinator
      if (existingCase.assigned_coordinator_id) {
        await createNotification({
          userId: existingCase.assigned_coordinator_id,
          title: isEmergency
            ? `🚨 EMERGENCY ALERT via WhatsApp (${existingCase.case_number})`
            : `WhatsApp Reply: ${senderName} (${existingCase.case_number})`,
          body: `"${cleanText.slice(0, 100)}"`,
          linkUrl: `/ops/cases/${caseId}`,
        });
      }

      await logAuditEvent({
        actorId: existingCase.patient_id,
        action: 'WHATSAPP_INBOUND_MESSAGE_LINKED',
        entityType: 'cases',
        entityId: caseId,
        metadata: {
          phone: cleanPhone,
          channel: 'whatsapp',
          is_emergency: isEmergency,
        },
      });

      return NextResponse.json({
        success: true,
        matched_case_id: caseId,
        case_number: existingCase.case_number,
        is_new_case: false,
        emergency_flagged: isEmergency,
        message: insertedMsg,
      });
    }

    // SCENARIO B: No active case -> Create new inquiry case (CASE-7)
    if (!patientId) {
      // Find or create user
      const guestEmail = `wa.${digitsOnly || Date.now()}@guest.medbridge.in`;
      const { data: existingUser } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('email', guestEmail)
        .maybeSingle();

      if (existingUser) {
        patientId = existingUser.id;
      } else {
        let newAuthId: string | null = null;
        try {
          const { data: authCreated } = await supabaseAdmin.auth.admin.createUser({
            email: guestEmail,
            email_confirm: true,
            user_metadata: { full_name: senderName, role: 'patient' },
          });
          newAuthId = authCreated?.user?.id || null;
        } catch {
          // If creation fails, proceed to fallback
        }

        if (newAuthId) {
          const { data: newUser } = await supabaseAdmin
            .from('user_profiles')
            .insert({
              id: newAuthId,
              email: guestEmail,
              full_name: senderName,
              phone: cleanPhone,
              role: 'patient',
              is_active: true,
            })
            .select('id')
            .single();
          patientId = newUser?.id || newAuthId;
        } else {
          const { data: fallbackPatient } = await supabaseAdmin
            .from('user_profiles')
            .select('id')
            .eq('role', 'patient')
            .limit(1)
            .maybeSingle();
          patientId = fallbackPatient?.id || null;
        }
      }
    }

    // Find coordinator Priya Sharma to assign
    const { data: priyaCoord } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .ilike('email', '%priya.ops%')
      .maybeSingle();

    const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const { data: newCase, error: caseErr } = await supabaseAdmin
      .from('cases')
      .insert({
        case_number: caseNumber,
        patient_id: patientId,
        assigned_coordinator_id: priyaCoord?.id || null,
        stage: '1_new_inquiry',
        tier: 'Free',
        entry_channel: 'whatsapp',
        condition_summary: cleanText,
        target_specialty: 'Medical Inquiry',
        preferred_cities: ['Delhi NCR'],
        preferred_language: 'English',
        urgency_level: isEmergency ? 'emergency' : 'routine',
        visa_invitation_status: 'not_requested',
        emergency_flagged: isEmergency,
        last_activity_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (caseErr) throw caseErr;

    // Append initial message
    const { data: newMsg } = await supabaseAdmin
      .from('case_messages')
      .insert({
        case_id: newCase.id,
        sender_id: patientId,
        sender_type: 'patient',
        channel: 'whatsapp',
        message_text: cleanText,
        emergency_triggered: isEmergency,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    // Notify coordinator of new inbound lead
    if (priyaCoord?.id) {
      await createNotification({
        userId: priyaCoord.id,
        title: isEmergency
          ? `🚨 URGENT: New WhatsApp Emergency Lead (${caseNumber})`
          : `New Inbound WhatsApp Case (${caseNumber})`,
        body: `${senderName} (${cleanPhone}): "${cleanText.slice(0, 100)}"`,
        linkUrl: `/ops/cases/${newCase.id}`,
      });
    }

    await logAuditEvent({
      actorId: patientId,
      action: 'WHATSAPP_INBOUND_NEW_CASE_CREATED',
      entityType: 'cases',
      entityId: newCase.id,
      metadata: {
        phone: cleanPhone,
        channel: 'whatsapp',
        case_number: caseNumber,
        is_emergency: isEmergency,
      },
    });

    return NextResponse.json({
      success: true,
      matched_case_id: newCase.id,
      case_number: newCase.case_number,
      is_new_case: true,
      emergency_flagged: isEmergency,
      message: newMsg,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
