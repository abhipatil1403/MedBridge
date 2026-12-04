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

  const [
    { data: doctors, error: doctorsError },
    { data: quoteRequests, error: quoteRequestsError },
    { data: teleconsultations, error: teleconsultationsError },
    { data: visaCases, error: visaCasesError },
    { data: claimedHospitals, error: claimedHospitalsError },
  ] = await Promise.all([
    supabaseAdmin
      .from("doctors")
      .select("*")
      .eq("primary_hospital_id", hospId)
      .order("full_name", { ascending: true }),
    supabaseAdmin
      .from("quote_requests")
      .select(
        "*, case:cases(*, patient:user_profiles!cases_patient_id_fkey(*)), preferred_doctor:doctors(*)",
      )
      .eq("hospital_id", hospId)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("teleconsultations")
      .select("*, doctor:doctors(*), patient:user_profiles(*), case:cases(*)")
      .eq("hospital_id", hospId)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("cases")
      .select("*, patient:user_profiles!cases_patient_id_fkey(*)")
      .contains("shortlisted_hospital_ids", [hospId])
      .in("visa_invitation_status", ["requested", "issued", "granted"])
      .order("created_at", { ascending: false }),
    supabaseAdmin.from("hospitals").select("*").eq("id", hospId),
  ]);
  if (
    doctorsError ||
    quoteRequestsError ||
    teleconsultationsError ||
    visaCasesError ||
    claimedHospitalsError
  )
    throw new Error("Could not load hospital information. Please try again.");
  return (
    <PortalShell
      role="provider_owner"
      title="Hospital workspace"
      subtitle="Manage quote requests, appointments and hospital information."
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
