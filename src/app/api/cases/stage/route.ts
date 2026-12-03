import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, nextStage, notes } = body;

    if (!caseId || !nextStage) {
      return NextResponse.json({ error: 'caseId and nextStage are required' }, { status: 400 });
    }

    // Fetch existing case
    const { data: existingCase, error: fetchError } = await supabaseAdmin
      .from('cases')
      .select('*')
      .eq('id', caseId)
      .single();

    if (fetchError || !existingCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // Update case stage
    const updatePayload: Record<string, any> = {
      stage: nextStage,
    };

    // If stage is travel planning or booking confirmed, update visa status appropriately
    if (nextStage === '6_booking_confirmed' && existingCase.visa_invitation_status === 'not_requested') {
      updatePayload.visa_invitation_status = 'requested';
    } else if (nextStage === '7_travel_planning') {
      updatePayload.visa_invitation_status = 'issued';
    }

    const { data: updatedCase, error: updateError } = await supabaseAdmin
      .from('cases')
      .update(updatePayload)
      .eq('id', caseId)
      .select('*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)')
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Audit log
    await logAuditEvent({
      actorId,
      action: 'CASE_STAGE_ADVANCED',
      entityType: 'cases',
      entityId: caseId,
      metadata: {
        previous_stage: existingCase.stage,
        new_stage: nextStage,
        case_number: existingCase.case_number,
        notes: notes || null,
      },
    });

    return NextResponse.json({ success: true, case: updatedCase });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
