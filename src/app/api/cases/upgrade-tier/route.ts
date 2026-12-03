import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

const TIER_PRICING: Record<string, number> = {
  Assisted: 99,
  Concierge: 499,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, tier, paymentMethod } = body;

    if (!caseId || !tier) {
      return NextResponse.json({ error: 'caseId and tier are required' }, { status: 400 });
    }

    if (!['Assisted', 'Concierge'].includes(tier)) {
      return NextResponse.json({ error: 'Tier must be Assisted or Concierge' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    const amountUsd = TIER_PRICING[tier] || 99;
    const invoiceNumber = `INV-MB-2026-${Math.floor(10000 + Math.random() * 90000)}`;

    // Update case record
    const { data: updatedCase, error: caseError } = await supabaseAdmin
      .from('cases')
      .update({
        tier,
        payment_status: 'paid',
        amount_paid_usd: amountUsd,
        invoice_number: invoiceNumber,
        last_activity_at: new Date().toISOString(),
      })
      .eq('id', caseId)
      .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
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
      message_text: `🎉 Care Plan Upgraded: Patient activated ${tier} Care ($${amountUsd} USD). Receipt generated: ${invoiceNumber}. Dedicated international coordinator and mobility services enabled.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    // Notify patient
    if (updatedCase?.patient_id) {
      await createNotification({
        userId: updatedCase.patient_id,
        title: `Plan Upgraded to ${tier} Care`,
        body: `Your payment of $${amountUsd} USD was successful. Official Tax Invoice ${invoiceNumber} generated.`,
        linkUrl: `/patient/cases/${caseId}`,
      });
    }

    // Notify coordinator
    if (updatedCase?.assigned_coordinator_id) {
      await createNotification({
        userId: updatedCase.assigned_coordinator_id,
        title: `Tier Upgrade: Case ${updatedCase.case_number}`,
        body: `Patient upgraded to ${tier} Care tier. Invoice: ${invoiceNumber}.`,
        linkUrl: `/ops/cases/${caseId}`,
      });
    }

    await logAuditEvent({
      actorId,
      action: 'CASE_TIER_UPGRADE_PAID',
      entityType: 'cases',
      entityId: caseId,
      metadata: {
        tier,
        amount_usd: amountUsd,
        invoice_number: invoiceNumber,
        payment_method: paymentMethod || 'credit_card',
      },
    });

    return NextResponse.json({
      success: true,
      case: updatedCase,
      receipt: {
        invoiceNumber,
        tier,
        amountUsd,
        paidAt: new Date().toISOString(),
        paymentStatus: 'paid',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
