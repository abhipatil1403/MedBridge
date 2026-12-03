import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const demoUserId = req.cookies.get('medbridge_user_id')?.value;
    const demoRole = req.cookies.get('medbridge_demo_role')?.value;

    let targetUserId = demoUserId;

    if (!targetUserId) {
      const { data: patientProfile } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'patient')
        .limit(1)
        .maybeSingle();

      targetUserId = patientProfile?.id;
    }

    if (!targetUserId) {
      return NextResponse.json({ error: 'User not authenticated' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reason = body.reason || 'Patient requested data erasure under India DPDP Act 2023';

    // Log deletion request to audit logs
    await supabaseAdmin.from('audit_logs').insert({
      actor_id: targetUserId,
      actor_role: demoRole || 'patient',
      action: 'dpdp_deletion_requested',
      entity_type: 'user_profile',
      entity_id: targetUserId,
      details: {
        reason,
        requested_at: new Date().toISOString(),
        dpdp_statutory_window_hours: 48,
        legal_mandate: 'Digital Personal Data Protection Act 2023 (Section 12 - Right to Erasure)',
      },
    });

    // Notify compliance team
    const { data: complianceOfficer } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('role', 'compliance_reviewer')
      .limit(1)
      .maybeSingle();

    if (complianceOfficer) {
      await supabaseAdmin.from('notifications').insert({
        user_id: complianceOfficer.id,
        title: 'DPDP Data Deletion Request Received',
        body: `A patient has requested permanent data erasure under DPDP Act 2023. Compliance review required within 48 hours.`,
        link_url: '/compliance',
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Your deletion request has been formally recorded under India DPDP Act 2023 (Section 12). Our Data Protection Officer will review and complete PII redaction and clinical archival within 48 hours.',
      request_id: `DPDP-DEL-${Date.now().toString().slice(-6)}`,
    });
  } catch (error: any) {
    console.error('Error logging DPDP deletion request:', error);
    return NextResponse.json(
      { error: 'Failed to submit DPDP deletion request' },
      { status: 500 }
    );
  }
}
