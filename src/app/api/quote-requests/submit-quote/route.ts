import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let {
      requestId,
      quoteRequestId,
      caseId,
      hospitalId,
      doctorId,
      treatmentPlanSummary,
      totalAmountUsd,
      amountUsd,
      estimatedStayDays,
      stayDays,
      inclusions,
      exclusions,
      validUntil,
    } = body;

    const rfqId = quoteRequestId || requestId;

    // Resolve caseId & hospitalId from quote_requests if not passed directly
    if (rfqId && (!caseId || !hospitalId)) {
      const { data: rfq } = await supabaseAdmin
        .from('quote_requests')
        .select('*')
        .eq('id', rfqId)
        .maybeSingle();

      if (rfq) {
        caseId = caseId || rfq.case_id;
        hospitalId = hospitalId || rfq.hospital_id;
        doctorId = doctorId || rfq.preferred_doctor_id;
      }
    }

    const finalAmount = totalAmountUsd ?? amountUsd;
    const finalStay = estimatedStayDays ?? stayDays ?? 7;

    if (!caseId || !hospitalId || !finalAmount || !treatmentPlanSummary) {
      return NextResponse.json(
        { error: 'caseId, hospitalId, amount, and treatmentPlanSummary are required' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // 1. Create quote in draft status (Hospital-submitted)
    const quotePayload = {
      case_id: caseId,
      hospital_id: hospitalId,
      doctor_id: doctorId || null,
      treatment_plan_summary: treatmentPlanSummary,
      total_amount_usd: Number(finalAmount),
      estimated_stay_days: Number(finalStay),
      inclusions: inclusions || ['Surgeon fees', 'Private room stay', 'OT charges'],
      exclusions: exclusions || ['Pre-existing condition medications'],
      valid_until: validUntil || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'draft',
    };

    const { data: quote, error: quoteError } = await supabaseAdmin
      .from('quotes')
      .insert(quotePayload)
      .select('*, hospital:hospitals(*), doctor:doctors(*)')
      .single();

    if (quoteError) {
      return NextResponse.json({ error: quoteError.message }, { status: 500 });
    }

    // 2. If rfqId provided, update quote_request status to quote_submitted
    if (rfqId) {
      await supabaseAdmin
        .from('quote_requests')
        .update({ status: 'quote_submitted', updated_at: new Date().toISOString() })
        .eq('id', rfqId);
    }

    // 3. Insert notification message in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: 'doctor',
      channel: 'web_chat',
      message_text: `Hospital International Desk has prepared an itemized proposal ($${Number(finalAmount).toLocaleString()}) for ${treatmentPlanSummary}. Submitted for Care Coordinator clinical verification.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    // 4. Audit Log
    await logAuditEvent({
      actorId,
      action: 'QUOTE_SUBMITTED_BY_HOSPITAL',
      entityType: 'quotes',
      entityId: quote.id,
      metadata: {
        case_id: caseId,
        hospital_id: hospitalId,
        quote_request_id: rfqId || null,
        total_amount_usd: Number(finalAmount),
      },
    });

    // 5. In-App Notification to Assigned Coordinator
    const { data: cData } = await supabaseAdmin
      .from('cases')
      .select('assigned_coordinator_id')
      .eq('id', caseId)
      .maybeSingle();

    if (cData?.assigned_coordinator_id) {
      await createNotification({
        userId: cData.assigned_coordinator_id,
        title: `New Hospital Quote: ${treatmentPlanSummary}`,
        body: `${quote.hospital?.name || 'Hospital'} submitted an itemized surgical proposal ($${Number(finalAmount).toLocaleString()}). Requires human verification.`,
        linkUrl: `/ops/cases/${caseId}`,
      });
    }

    return NextResponse.json({ success: true, quote });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
