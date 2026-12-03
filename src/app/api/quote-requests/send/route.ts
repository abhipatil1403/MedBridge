import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, hospitalId, preferredDoctorId, clinicalNotes } = body;

    if (!caseId || !hospitalId) {
      return NextResponse.json({ error: 'caseId and hospitalId are required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    const notes = clinicalNotes?.trim() || 'Please evaluate patient records and provide itemized surgical package estimate.';

    // Upsert quote_request (handle unique constraint on case_id, hospital_id)
    const { data: quoteRequest, error: qrError } = await supabaseAdmin
      .from('quote_requests')
      .upsert(
        {
          case_id: caseId,
          hospital_id: hospitalId,
          requested_by_coordinator_id: actorId,
          preferred_doctor_id: preferredDoctorId || null,
          clinical_notes_for_hospital: notes,
          status: 'pending_hospital',
        },
        { onConflict: 'case_id,hospital_id' }
      )
      .select('*, hospital:hospitals(*), preferred_doctor:doctors(*)')
      .single();

    if (qrError) {
      return NextResponse.json({ error: qrError.message }, { status: 500 });
    }

    // Advance case stage to 4_quote_requested if earlier
    await supabaseAdmin
      .from('cases')
      .update({ stage: '4_quote_requested' })
      .eq('id', caseId);

    // Audit log
    await logAuditEvent({
      actorId,
      action: 'QUOTE_REQUEST_SENT',
      entityType: 'quote_requests',
      entityId: quoteRequest.id,
      metadata: {
        case_id: caseId,
        hospital_id: hospitalId,
        preferred_doctor_id: preferredDoctorId || null,
      },
    });

    return NextResponse.json({ success: true, quoteRequest });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
