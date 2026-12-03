import { requireRole, accessibleCase } from '@/lib/workflow';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const actor=await requireRole(['coordinator','case_manager','admin']);
    const body = await req.json();
    const { caseId, hospitalId } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    await accessibleCase(caseId);
    // Update case visa_invitation_status to requested
    const { data: updatedCase, error: caseError } = await supabaseAdmin
      .from('cases')
      .update({
        visa_invitation_status: 'requested',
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
      sender_type: 'coordinator',
      channel: 'web_chatbot',
      message_text: `Care Coordinator Priya Sharma has submitted an official request to the Hospital International Patient Desk to generate your Indian e-Medical Visa Invitation Letter.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    await logAuditEvent({
      actorId,
      action: 'VISA_INVITATION_LETTER_REQUESTED',
      entityType: 'cases',
      entityId: caseId,
      metadata: { hospital_id: hospitalId || null },
    });

    return NextResponse.json({ success: true, case: updatedCase });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
