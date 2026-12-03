import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, hospitalId, visaLetterUrl } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    const letterUrl = visaLetterUrl || `https://storage.medbridge.in/visa-invitations/${caseId}-hospital-invitation.pdf`;

    // Update case visa_invitation_status to issued and set visa_letter_url
    const { data: updatedCase, error: caseError } = await supabaseAdmin
      .from('cases')
      .update({
        visa_invitation_status: 'issued',
        visa_letter_url: letterUrl,
      })
      .eq('id', caseId)
      .select('*')
      .single();

    if (caseError) {
      return NextResponse.json({ error: caseError.message }, { status: 500 });
    }

    // Insert alert in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: 'doctor',
      channel: 'web_chat',
      message_text: `Official Indian e-Medical Visa Invitation Letter has been issued and uploaded by the Hospital International Patient Desk. You can download this document directly from your portal to apply on the Government of India e-Visa portal.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    await logAuditEvent({
      actorId,
      action: 'VISA_INVITATION_LETTER_ISSUED',
      entityType: 'cases',
      entityId: caseId,
      metadata: { hospital_id: hospitalId || null, visa_letter_url: letterUrl },
    });

    // Notify Patient & Coordinator
    if (updatedCase?.patient_id) {
      await createNotification({
        userId: updatedCase.patient_id,
        title: 'Official Medical Visa Letter Issued',
        body: 'Your official Indian e-Medical Visa Invitation Letter has been issued by the hospital and is ready for download in your portal.',
        linkUrl: `/patient/cases/${caseId}`,
      });
    }

    if (updatedCase?.assigned_coordinator_id) {
      await createNotification({
        userId: updatedCase.assigned_coordinator_id,
        title: `Visa Letter Issued: ${updatedCase.case_number}`,
        body: `Hospital IPD issued the official e-Med Visa Invitation Letter for case ${updatedCase.case_number}.`,
        linkUrl: `/ops/cases/${caseId}`,
      });
    }

    return NextResponse.json({ success: true, case: updatedCase });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
