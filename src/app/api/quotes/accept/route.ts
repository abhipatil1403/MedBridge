import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let { quoteId, caseId } = body;

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // 1. Update quote status to accepted
    const { data: updatedQuote, error: quoteError } = await supabaseAdmin
      .from('quotes')
      .update({
        status: 'accepted',
        verified_at: new Date().toISOString(),
      })
      .eq('id', quoteId)
      .select('*, hospital:hospitals(*), doctor:doctors(*)')
      .single();

    if (quoteError) {
      return NextResponse.json({ error: quoteError.message }, { status: 500 });
    }

    const targetCaseId = caseId || updatedQuote.case_id;

    // 2. Advance case stage to 6_booking_confirmed and set visa status to 'issued'
    let updatedCase = null;
    if (targetCaseId) {
      const { data: cData, error: caseError } = await supabaseAdmin
        .from('cases')
        .update({
          stage: '6_booking_confirmed',
          visa_invitation_status: 'issued',
        })
        .eq('id', targetCaseId)
        .select('*')
        .single();

      if (caseError) {
        return NextResponse.json({ error: caseError.message }, { status: 500 });
      }
      updatedCase = cData;

      // 3. Insert system message into case_messages
      const hospName = updatedQuote.hospital?.name || 'the hospital';
      await supabaseAdmin.from('case_messages').insert({
        case_id: targetCaseId,
        sender_id: actorId,
        sender_type: 'coordinator',
        channel: 'web_chat',
        message_text: `🎉 Formal Booking Confirmed! Patient accepted quote for ${updatedQuote.treatment_plan_summary} at ${hospName}. Official Visa Invitation Letter requested from hospital IPD.`,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      });

      // 4. Audit Log
      await logAuditEvent({
        actorId,
        action: 'QUOTE_ACCEPTED_BY_PATIENT',
        entityType: 'cases',
        entityId: targetCaseId,
        metadata: {
          quote_id: quoteId,
          hospital_id: updatedQuote.hospital_id,
          total_amount_usd: updatedQuote.total_amount_usd,
        },
      });
    }

    return NextResponse.json({ success: true, case: updatedCase, quote: updatedQuote });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
