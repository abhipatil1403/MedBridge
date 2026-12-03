import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      caseId,
      passportCountry,
      companionCount,
      arrivalFlightNumber,
      arrivalDatetime,
      hotelPreference,
      wheelchairAssistance,
      medifClearance,
      stretcherAssistance,
      createPickupTask,
      createHotelTask,
      city = 'Delhi',
      hotelArea,
      rooms = 1,
      guests = 1,
      checkInDate,
      checkOutDate,
      accessibilityNotes,
    } = body;

    if (!caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // Fetch existing case with patient details
    const { data: existingCase } = await supabaseAdmin
      .from('cases')
      .select('*, patient:user_profiles!cases_patient_id_fkey(*)')
      .eq('id', caseId)
      .single();

    const updatePayload: Record<string, any> = {
      passport_country: passportCountry || null,
      companion_count: companionCount !== undefined ? Number(companionCount) : 1,
      arrival_flight_number: arrivalFlightNumber || null,
      arrival_datetime: arrivalDatetime || null,
      hotel_preference: hotelPreference || null,
    };

    // If stage was 6_booking_confirmed, advance to 7_travel_planning
    if (existingCase && existingCase.stage === '6_booking_confirmed') {
      updatePayload.stage = '7_travel_planning';
    }

    const { data: updatedCase, error: caseError } = await supabaseAdmin
      .from('cases')
      .update(updatePayload)
      .eq('id', caseId)
      .select('*')
      .single();

    if (caseError) {
      return NextResponse.json({ error: caseError.message }, { status: 500 });
    }

    // Find Ground Logistics Partner
    const { data: partner } = await supabaseAdmin
      .from('user_profiles')
      .select('id, full_name')
      .eq('role', 'local_partner')
      .limit(1)
      .maybeSingle();

    const partnerId = partner?.id || null;
    const patientName = (existingCase?.patient as any)?.full_name || 'International Patient';
    const createdTasks: any[] = [];

    // 1. Create Airport Pickup Task if requested
    if (createPickupTask && partnerId) {
      const specialReqs = [
        wheelchairAssistance ? 'Wheelchair Assistance (WCHR/WCHC)' : null,
        medifClearance ? 'MEDIF Airline Medical Clearance' : null,
        stretcherAssistance ? 'Stretcher / Ambulance Transfer' : null,
      ].filter(Boolean).join(', ') || 'Standard Luggage & Patient Meet & Greet';

      const pickupPayload = {
        case_id: caseId,
        partner_id: partnerId,
        task_type: 'airport_pickup' as const,
        patient_display_name: `${patientName} (${companionCount || 1} Pax)`,
        city: city || 'Delhi',
        language_required: 'English & Arabic',
        scheduled_at: arrivalDatetime || new Date().toISOString(),
        pickup_or_venue_details: `Flight ${arrivalFlightNumber || 'Scheduled'}. Requirements: ${specialReqs}. Attendants: ${companionCount || 0}.`,
        payout_amount_usd: 45.0,
        status: 'assigned' as const,
      };

      const { data: pickupTask } = await supabaseAdmin
        .from('logistics_tasks')
        .insert(pickupPayload)
        .select('*')
        .single();

      if (pickupTask) {
        createdTasks.push(pickupTask);
      }
    }

    // 2. Create Hotel / Recovery Stay Task if requested
    if (createHotelTask && partnerId) {
      const hotelPayload = {
        case_id: caseId,
        partner_id: partnerId,
        task_type: 'hotel_booking' as const,
        patient_display_name: `${patientName} (${guests || 1} Guests)`,
        city: city || 'Delhi',
        language_required: 'English',
        scheduled_at: checkInDate ? new Date(checkInDate).toISOString() : arrivalDatetime || new Date().toISOString(),
        pickup_or_venue_details: `Recovery Stay: ${hotelArea || hotelPreference || 'Near Hospital'}. Rooms: ${rooms}, Guests: ${guests}. Check-in: ${checkInDate || 'TBD'} to Check-out: ${checkOutDate || 'TBD'}. Amenities: ${accessibilityNotes || 'Wheelchair-accessible suite with elevator access'}.`,
        payout_amount_usd: 60.0,
        status: 'assigned' as const,
      };

      const { data: hotelTask } = await supabaseAdmin
        .from('logistics_tasks')
        .insert(hotelPayload)
        .select('*')
        .single();

      if (hotelTask) {
        createdTasks.push(hotelTask);
      }
    }

    // Insert alert in case_messages
    const taskSummary = createdTasks.length > 0 ? ` [${createdTasks.length} Ground logistics task(s) dispatched to local mobility partner]` : '';
    await supabaseAdmin.from('case_messages').insert({
      case_id: caseId,
      sender_id: actorId,
      sender_type: 'patient',
      channel: 'web_chat',
      message_text: `Patient updated travel & stay preferences: Flight ${arrivalFlightNumber || 'TBD'} arriving ${arrivalDatetime ? new Date(arrivalDatetime).toUTCString() : 'on schedule'} with ${companionCount || 1} companion(s). Preferred hotel: ${hotelPreference || hotelArea || 'Hospital-adjacent recovery suite'}.${taskSummary}`,
      ai_model_version: null,
      emergency_triggered: false,
      clinical_refusal_triggered: false,
      created_at: new Date().toISOString(),
    });

    // Notify coordinator
    if (existingCase?.assigned_coordinator_id) {
      await createNotification({
        userId: existingCase.assigned_coordinator_id,
        title: `Flight & Recovery Stay Updated (${existingCase.case_number})`,
        body: `Patient submitted flight ${arrivalFlightNumber || 'details'} & stay request near ${hotelArea || city}.`,
        linkUrl: `/ops/cases/${caseId}`,
      });
    }

    // Notify partner if tasks were created
    if (createdTasks.length > 0 && partnerId) {
      await createNotification({
        userId: partnerId,
        title: `New Ground Logistics Task Assigned (${existingCase?.case_number || 'Case'})`,
        body: `Pickup/accommodation task for ${patientName} in ${city} has been added to your dispatch queue.`,
        linkUrl: '/partner',
      });
    }

    await logAuditEvent({
      actorId,
      action: 'TRAVEL_LOGISTICS_SUBMITTED',
      entityType: 'cases',
      entityId: caseId,
      metadata: {
        ...updatePayload,
        tasksCreated: createdTasks.length,
      },
    });

    return NextResponse.json({
      success: true,
      case: updatedCase,
      tasks: createdTasks,
      message: 'Travel and recovery stay preferences saved successfully.',
    });
  } catch (err: any) {
    console.error('Error saving travel details:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
