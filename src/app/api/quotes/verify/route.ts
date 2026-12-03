import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let { quoteId, caseId, checklistNotes, verificationNotes } = body;

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // 1. Verify and release quote (set status to sent)
    const { data: updatedQuote, error: quoteError } = await supabaseAdmin
      .from('quotes')
      .update({
        status: 'sent',
        verified_by_coordinator_id: actorId,
        verified_at: new Date().toISOString(),
      })
      .eq('id', quoteId)
      .select('*, hospital:hospitals(*), doctor:doctors(*)')
      .single();

    if (quoteError) {
      return NextResponse.json({ error: quoteError.message }, { status: 500 });
    }

    const targetCaseId = caseId || updatedQuote.case_id;

    // 2. Advance case stage to 5_quote_sent
    if (targetCaseId) {
      await supabaseAdmin
        .from('cases')
        .update({ stage: '5_quote_sent' })
        .eq('id', targetCaseId);
    }

    // 3. Post coordinator message to patient
    const hospName = updatedQuote.hospital?.name || 'Accredited Hospital';
    if (targetCaseId) {
      await supabaseAdmin.from('case_messages').insert({
        case_id: targetCaseId,
        sender_id: actorId,
        sender_type: 'coordinator',
        channel: 'web_chat',
        message_text: `Verified Hospital Quote Released: ${hospName} has offered an itemized package ($${updatedQuote.total_amount_usd.toLocaleString()}) for ${updatedQuote.treatment_plan_summary}. Verified against NABH/JCI clinical price benchmarks. Review your options in your patient portal.`,
        ai_model_version: null,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
        created_at: new Date().toISOString(),
      });
    }

    // 4. Audit Log
    await logAuditEvent({
      actorId,
      action: 'QUOTE_VERIFIED_AND_RELEASED',
      entityType: 'quotes',
      entityId: quoteId,
      metadata: {
        case_id: targetCaseId,
        total_amount_usd: updatedQuote.total_amount_usd,
        notes: checklistNotes || verificationNotes || 'Checklist verified',
      },
    });

    // 5. In-App Notification to Patient
    if (targetCaseId) {
      const { data: pCase } = await supabaseAdmin
        .from('cases')
        .select('patient_id')
        .eq('id', targetCaseId)
        .maybeSingle();

      if (pCase?.patient_id) {
        await createNotification({
          userId: pCase.patient_id,
          title: `Verified Hospital Quote: ${hospName}`,
          body: `An official itemized surgical package ($${updatedQuote.total_amount_usd.toLocaleString()}) for ${updatedQuote.treatment_plan_summary} has been verified and released to your portal.`,
          linkUrl: `/patient/cases/${targetCaseId}`,
        });
      }
    }

    return NextResponse.json({ success: true, quote: updatedQuote });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
