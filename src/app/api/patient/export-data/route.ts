import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // Determine user from demo cookies or headers
    const demoUserId = req.cookies.get('medbridge_user_id')?.value;
    const demoRole = req.cookies.get('medbridge_demo_role')?.value;

    let targetUserId = demoUserId;

    if (!targetUserId) {
      // Find default patient demo user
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

    // Fetch user profile
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('*')
      .eq('id', targetUserId)
      .maybeSingle();

    // Fetch user cases
    const { data: cases } = await supabaseAdmin
      .from('cases')
      .select('*, quotes(*), quote_requests(*), teleconsultations(*)')
      .eq('patient_id', targetUserId);

    // Fetch user notifications
    const { data: notifications } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('user_id', targetUserId);

    // Fetch case messages
    const caseIds = (cases || []).map((c) => c.id);
    let messages: any[] = [];
    if (caseIds.length > 0) {
      const { data: msgData } = await supabaseAdmin
        .from('case_messages')
        .select('*')
        .in('case_id', caseIds);
      messages = msgData || [];
    }

    // Assemble DPDP export object
    const exportData = {
      export_version: '2.0.0',
      compliance_standard: 'Digital Personal Data Protection Act 2023 (India) & HIPAA Privacy Rule',
      exported_at: new Date().toISOString(),
      patient_profile: profile,
      medical_cases: cases || [],
      case_messages: messages,
      notifications: notifications || [],
      data_fiduciary: {
        legal_name: 'MedBridge India Technologies Pvt. Ltd.',
        jurisdiction: 'New Delhi, India',
        grievance_contact: 'privacy@medbridge.in',
      },
    };

    // Log export event to audit logs
    await supabaseAdmin.from('audit_logs').insert({
      actor_id: targetUserId,
      actor_role: demoRole || 'patient',
      action: 'dpdp_data_exported',
      entity_type: 'user_profile',
      entity_id: targetUserId,
      details: {
        cases_count: cases?.length || 0,
        messages_count: messages.length,
        timestamp: new Date().toISOString(),
      },
    });

    const filename = `medbridge_patient_data_${profile?.full_name?.toLowerCase().replace(/\s+/g, '_') || 'patient'}.json`;

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting patient data:', error);
    return NextResponse.json(
      { error: 'Failed to generate patient data export' },
      { status: 500 }
    );
  }
}
