import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      caseId,
      hospitalId,
      doctorId,
      amountUsd,
      stayDays,
      treatmentPlanSummary,
      inclusions,
      exclusions,
    } = body;

    if (!caseId || !hospitalId || !amountUsd) {
      return NextResponse.json(
        { error: 'caseId, hospitalId, and amountUsd are required' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    const quotePayload = {
      case_id: caseId,
      hospital_id: hospitalId,
      doctor_id: doctorId || null,
      treatment_plan_summary:
        treatmentPlanSummary ||
        'Comprehensive inpatient surgical package including pre-op diagnostics, OT charges, and specialist consultation.',
      total_amount_usd: Number(amountUsd),
      estimated_stay_days: Number(stayDays) || 7,
      inclusions: inclusions || [
        'Surgeon & Anesthesia Fees',
        'Inpatient Private Room Stay',
        'Routine OT Consumables & Medications',
        'Airport Pickup & Concierge Transfer',
      ],
      exclusions: exclusions || [
        'Treatment for unrelated pre-existing comorbidities',
        'Extended ICU stay exceeding protocol',
        'Specialty blood components beyond standard pack',
      ],
      valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      verified_by_coordinator_id: actorId,
      verified_at: new Date().toISOString(),
      status: 'sent',
    };

    const { data: quote, error: quoteError } = await supabaseAdmin
      .from('quotes')
      .insert(quotePayload)
      .select('*, hospital:hospitals(*), doctor:doctors(*)')
      .single();

    if (quoteError) {
      return NextResponse.json({ error: quoteError.message }, { status: 500 });
    }

    // Advance case stage to 5_quote_sent
    await supabaseAdmin
      .from('cases')
      .update({ stage: '5_quote_sent' })
      .eq('id', caseId);

    // Insert alert in case_messages
    await supabaseAdmin.from('case_messages').insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: 'coordinator',
      channel: 'web_chat',
      message_text: `New verified quote proposal delivered: $${Number(amountUsd).toLocaleString()} for ${quote.treatment_plan_summary}. Valid for 30 days.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    // Audit log
    await logAuditEvent({
      actorId,
      action: 'QUOTE_CREATED',
      entityType: 'quotes',
      entityId: quote.id,
      metadata: {
        case_id: caseId,
        hospital_id: hospitalId,
        amount_usd: Number(amountUsd),
      },
    });

    return NextResponse.json({ success: true, quote });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
