import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // Fetch case and patient profile
    const { data: c, error: cErr } = await supabaseAdmin
      .from('cases')
      .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
      .eq('id', caseId)
      .single();

    if (cErr || !c) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    // Find local ground partner
    const { data: partner } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('role', 'local_partner')
      .limit(1)
      .maybeSingle();

    const partnerId = partner?.id || null;

    const patientDisplayName = (c.patient as any)?.full_name
      ? `${(c.patient as any).full_name.split(' ')[0]} (${c.companion_count || 1} Pax)`
      : 'Patient & Companion';

    const city = c.preferred_cities?.[0] || 'Delhi';
    const scheduledAt = c.arrival_datetime || new Date(Date.now() + 86400000 * 3).toISOString();
    const flightInfo = c.arrival_flight_number ? `Flight ${c.arrival_flight_number}` : 'International Flight Arrival';
    const hotelInfo = c.hotel_preference || 'Lemon Tree Premier Aerocity';

    // Create 2 privacy-shielded logistics tasks (airport pickup & interpreter)
    const tasksToInsert = [
      {
        case_id: caseId,
        partner_id: partnerId,
        task_type: 'airport_pickup',
        patient_display_name: patientDisplayName,
        city,
        language_required: `${c.preferred_language || 'Arabic'} & English`,
        scheduled_at: scheduledAt,
        pickup_or_venue_details: `IGI Airport Terminal 3, ${flightInfo}. Transit to ${hotelInfo}.`,
        payout_amount_usd: 45.0,
        status: 'assigned',
      },
      {
        case_id: caseId,
        partner_id: partnerId,
        task_type: 'interpreter',
        patient_display_name: (c.patient as any)?.full_name || 'Patient',
        city,
        language_required: c.preferred_language || 'Arabic',
        scheduled_at: new Date(new Date(scheduledAt).getTime() + 86400000).toISOString(),
        pickup_or_venue_details: `Hospital International Patient Lounge OPD Block. Certified medical interpreter required for specialist consultation.`,
        payout_amount_usd: 80.0,
        status: 'assigned',
      }
    ];

    const { data: tasks, error: taskErr } = await supabaseAdmin
      .from('logistics_tasks')
      .insert(tasksToInsert)
      .select('*');

    if (taskErr) {
      return NextResponse.json({ error: taskErr.message }, { status: 500 });
    }

    // Message to patient
    await supabaseAdmin.from('case_messages').insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: 'coordinator',
      channel: 'web_chat',
      message_text: `Ground mobility and certified medical interpreter dispatched! Delhi Airport Mobility Team will meet you at Terminal 3 arrival gates with private wheelchair-accessible transport to ${hotelInfo}.`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    await logAuditEvent({
      actorId,
      action: 'LOGISTICS_TASKS_DISPATCHED',
      entityType: 'cases',
      entityId: caseId,
      metadata: { task_count: tasks.length, city, partner_id: partnerId },
    });

    return NextResponse.json({ success: true, tasks });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
