import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { hospitalId, doctorId, accreditationNumber } = body;

    if (!hospitalId && !doctorId) {
      return NextResponse.json({ error: 'hospitalId or doctorId is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    if (hospitalId) {
      const { data: hospital, error } = await supabaseAdmin
        .from('hospitals')
        .update({
          is_claimed: true,
          verification: 'Verified NABH/JCI Facility Partner',
        })
        .eq('id', hospitalId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: 'HOSPITAL_PROFILE_CLAIMED',
        entityType: 'hospitals',
        entityId: hospitalId,
        metadata: { hospital_name: hospital.name, accreditation_number: accreditationNumber || null },
      });

      return NextResponse.json({ success: true, hospital });
    } else {
      const { data: doctor, error } = await supabaseAdmin
        .from('doctors')
        .update({
          is_claimed: true,
          verification: 'Verified Licensed Specialist',
        })
        .eq('id', doctorId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: 'DOCTOR_PROFILE_CLAIMED',
        entityType: 'doctors',
        entityId: doctorId,
        metadata: { doctor_name: doctor.full_name },
      });

      return NextResponse.json({ success: true, doctor });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
