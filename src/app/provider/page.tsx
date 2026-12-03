import { supabaseAdmin } from '@/lib/supabase/admin';
import { ProviderClient } from './provider-client';
import { PortalShell } from '@/components/portal-shell';
import { ShieldCheck, Building2 } from 'lucide-react';
import { cookies } from 'next/headers';
import { syncProviderAffiliation } from '@/lib/provider-sync';

export const revalidate = 0; // Dynamic provider portal

export default async function ProviderPortalPage() {
  // 1. Resolve logged-in provider profile from cookies/auth
  const cookieStore = await cookies();
  const activeRole = cookieStore.get('medbridge_demo_role')?.value;
  const userId = cookieStore.get('medbridge_user_id')?.value;

  let profileQuery = supabaseAdmin.from('user_profiles').select('*');
  if (userId) {
    profileQuery = profileQuery.eq('id', userId);
  } else if (activeRole) {
    profileQuery = profileQuery.eq('role', activeRole);
  } else {
    profileQuery = profileQuery.eq('role', 'provider_owner');
  }

  const { data: userProfile } = await profileQuery.limit(1).maybeSingle();

  // 2. Automatically resolve provider's hospital and doctors on the fly
  const { hospital: primaryHospital, doctor, doctorIds } = await syncProviderAffiliation(userProfile);
  const hospId = primaryHospital.id;

  // 3. Query doctors affiliated with this hospital or matching hospital name
  const { data: doctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .or(`primary_hospital_id.eq.${hospId},hospital_affiliation_name.ilike.%${primaryHospital.name.split(' ')[0]}%${doctor?.id ? `,id.eq.${doctor.id}` : ''}`)
    .order('full_name', { ascending: true });

  // 4. Query quote requests (RFQs from coordinators)
  const { data: quoteRequests } = await supabaseAdmin
    .from('quote_requests')
    .select('*, case:cases(*, patient:user_profiles(*)), preferred_doctor:doctors(*)')
    .eq('hospital_id', hospId)
    .order('created_at', { ascending: false });

  // 5. Query teleconsultations & second opinions matching hospital_id, doctor_id, or patient_questions
  const docIdsFilter = doctorIds && doctorIds.length > 0 ? doctorIds.join(',') : hospId;
  const { data: teleconsultations } = await supabaseAdmin
    .from('teleconsultations')
    .select('*, doctor:doctors(*), patient:user_profiles(*), case:cases(*)')
    .or(`hospital_id.eq.${hospId},doctor_id.in.(${docIdsFilter}),patient_questions.ilike.%Rajesh%,patient_questions.ilike.%Tariq%`)
    .order('created_at', { ascending: false });

  // 6. Query cases requiring or having visa letters
  const { data: visaCases } = await supabaseAdmin
    .from('cases')
    .select('*, patient:user_profiles(*)')
    .in('stage', ['6_booking_confirmed', '7_travel_planning', '8_in_treatment'])
    .order('created_at', { ascending: false });

  // 7. Query all claimed hospitals list
  const { data: claimedHospitals } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .limit(5);

  return (
    <PortalShell
      role="provider_owner"
      title={`${primaryHospital.name} · Provider Command Portal`}
      subtitle={`Hospital ID: ${hospId.slice(0, 8)}… · JCI & NABH Accredited · New Delhi, India · Managing surgical packages, specialist roster, teleconsultations & e-Med visa letters.`}
      actions={
        <div className="flex items-center gap-2 bg-[#f0fdfa] border border-[#2f7b62]/30 px-3 py-1.5 rounded-xl text-xs text-[#2f7b62] font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>Accredited Hospital IPD Desk</span>
        </div>
      }
    >
      <ProviderClient
        hospital={primaryHospital}
        initialDoctors={doctors || []}
        initialQuoteRequests={quoteRequests || []}
        initialTeleconsultations={teleconsultations || []}
        initialVisaCases={visaCases || []}
        claimedHospitals={claimedHospitals || []}
      />
    </PortalShell>
  );
}
