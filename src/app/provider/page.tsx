import { requireRole, withoutGuestTokens } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ProviderClient } from "./provider-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck, Building2 } from "lucide-react";
import { cookies } from "next/headers";
import { syncProviderAffiliation } from "@/lib/provider-sync";

export const revalidate = 0; // Dynamic provider portal

export default async function ProviderPortalPage() {
  const userProfile = await requireRole(["provider_owner", "admin"]);

  // 2. Automatically resolve provider's hospital and doctors on the fly
  const {
    hospital: primaryHospital,
    doctor,
    doctorIds,
  } = await syncProviderAffiliation(userProfile);
  const hospId = primaryHospital.id;

  // 3. Query doctors affiliated with this hospital or matching hospital name
  const { data: doctors, error: doctorsError } = await supabaseAdmin
    .from("doctors")
    .select("*")
    .eq("primary_hospital_id", hospId)
    .order("full_name", { ascending: true });
  if (doctorsError)
    throw new Error("Could not load workspace information. Please try again.");

  // 4. Query quote requests (RFQs from coordinators)
  const { data: quoteRequests, error: quoteRequestsError } = await supabaseAdmin
    .from("quote_requests")
    .select(
      "*, case:cases(*, patient:user_profiles!cases_patient_id_fkey(*)), preferred_doctor:doctors(*)",
    )
    .eq("hospital_id", hospId)
    .order("created_at", { ascending: false });
  if (quoteRequestsError)
    throw new Error("Could not load workspace information. Please try again.");

  // 5. Query teleconsultations & second opinions matching hospital_id, doctor_id, or patient_questions
  const docIdsFilter =
    doctorIds && doctorIds.length > 0 ? doctorIds.join(",") : hospId;
  const { data: teleconsultations, error: teleconsultationsError } =
    await supabaseAdmin
      .from("teleconsultations")
      .select("*, doctor:doctors(*), patient:user_profiles(*), case:cases(*)")
      .eq("hospital_id", hospId)
      .order("created_at", { ascending: false });
  if (teleconsultationsError)
    throw new Error("Could not load workspace information. Please try again.");

  // 6. Query cases requiring or having visa letters
  const { data: visaCases, error: visaCasesError } = await supabaseAdmin
    .from("cases")
    .select("*, patient:user_profiles!cases_patient_id_fkey(*)")
    .contains("shortlisted_hospital_ids", [hospId])
    .in("visa_invitation_status", ["requested", "issued", "granted"])
    .order("created_at", { ascending: false });
  if (visaCasesError)
    throw new Error("Could not load workspace information. Please try again.");

  // 7. Query all claimed hospitals list
  const { data: claimedHospitals, error: claimedHospitalsError } =
    await supabaseAdmin.from("hospitals").select("*").eq("id", hospId);
  if (claimedHospitalsError)
    throw new Error("Could not load workspace information. Please try again.");

  return (
    <PortalShell
      role="provider_owner"
      title={`${primaryHospital.name} · Provider Command Portal`}
      subtitle="Quotes, consultations and visa letters"
      actions={
        <div className="flex items-center gap-2 bg-[#f0fdfa] border border-[#0B5C4C]/30 px-3 py-1.5 rounded-xl text-sm text-[#0B5C4C] font-medium">
          <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
          <span>Accredited Hospital IPD Desk</span>
        </div>
      }
    >
      <ProviderClient
        hospital={primaryHospital}
        initialDoctors={doctors || []}
        initialQuoteRequests={withoutGuestTokens(quoteRequests || [])}
        initialTeleconsultations={withoutGuestTokens(teleconsultations || [])}
        initialVisaCases={withoutGuestTokens(visaCases || [])}
        claimedHospitals={claimedHospitals || []}
      />
    </PortalShell>
  );
}
