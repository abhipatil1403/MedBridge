import { ConsultationDesk } from "@/components/consultation-desk";
import { consultationList } from "@/lib/consultations";
import { requireRole, withoutGuestTokens } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ServiceSchedule } from "@/components/service-schedule";
import { ProviderClient } from "./provider-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck, Building2 } from "@/components/ui-icons";
import { cookies } from "next/headers";
import { HospitalSelector } from "@/components/hospital-selector";
import { syncProviderAffiliation } from "@/lib/provider-sync";

export const revalidate = 0; // Dynamic provider portal

export default async function ProviderPortalPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const userProfile = await requireRole(["provider_owner", "doctor", "admin"]);

  if (userProfile.role === "doctor")
    return (
      <PortalShell
        role="doctor"
        title="Your appointments"
        subtitle="Review consultation requests, confirm times and join your private rooms."
      >
        <ConsultationDesk
          actor={userProfile}
          initialAppointments={await consultationList(userProfile)}
        />
      </PortalShell>
    );
  let hospitalOptions: any[] = [];
  let effectiveProfile = userProfile;
  if (userProfile.role === "admin") {
    const { data: options, error } = await supabaseAdmin
      .from("hospitals")
      .select("id,name,city")
      .order("name");
    if (error) throw error;
    hospitalOptions = options || [];
    const chosen = (await searchParams)?.hospital;
    if (
      typeof chosen !== "string" ||
      !hospitalOptions.some((h) => h.id === chosen)
    )
      return (
        <PortalShell
          role="admin"
          title="Hospital management"
          subtitle="Choose a hospital to manage its requests, appointments, specialists and visa letters."
        >
          <HospitalSelector hospitals={hospitalOptions} />
        </PortalShell>
      );
    effectiveProfile = { ...userProfile, affiliated_hospital_id: chosen };
  }
  const { hospital: primaryHospital } =
    await syncProviderAffiliation(effectiveProfile);
  const hospId = primaryHospital.id;

  const [
    { data: doctors, error: doctorsError },
    { data: quoteRequests, error: quoteRequestsError },
    { data: teleconsultations, error: teleconsultationsError },
    { data: visaCases, error: visaCasesError },
    { data: claimedHospitals, error: claimedHospitalsError },
    { data: acceptedPlans, error: plansError },
    { data: pendingReviews, error: reviewsError },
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
      .select(
        "*, doctor:doctors(id,full_name,specialty), hospital:hospitals(id,name), patient:user_profiles!patient_id(id,full_name,email,phone,country), case:cases(id,case_number)",
      )
      .eq("hospital_id", hospId)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("cases")
      .select("*, patient:user_profiles!cases_patient_id_fkey(*)")
      .contains("shortlisted_hospital_ids", [hospId])
      .in("visa_invitation_status", ["requested", "issued", "granted"])
      .order("created_at", { ascending: false }),
    supabaseAdmin.from("hospitals").select("*").eq("id", hospId),
    supabaseAdmin
      .from("quotes")
      .select("case_id")
      .eq("hospital_id", hospId)
      .eq("status", "accepted"),
    supabaseAdmin
      .from("compliance_reviews")
      .select("entity_id")
      .eq("status", "pending")
      .contains("submission_metadata", { hospital_id: hospId }),
  ]);
  if (
    doctorsError ||
    quoteRequestsError ||
    teleconsultationsError ||
    visaCasesError ||
    claimedHospitalsError ||
    plansError ||
    reviewsError
  )
    throw new Error("Could not load hospital information. Please try again.");
  const caseIds = [...new Set((acceptedPlans || []).map((q) => q.case_id))];
  const { data: checkins, error: checkinError } = caseIds.length
    ? await supabaseAdmin
        .from("case_messages")
        .select("id,case_id,message_text,created_at,case:cases(case_number)")
        .in("case_id", caseIds)
        .like("message_text", "Recovery check-in%: %")
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [], error: null };
  if (checkinError) throw new Error("Could not load patient check-ins.");
  return (
    <PortalShell
      role="provider_owner"
      title="Hospital workspace"
      subtitle="Manage quote requests, appointments and hospital information."
    >
      {userProfile.role === "admin" && (
        <HospitalSelector hospitals={hospitalOptions} selected={hospId} />
      )}
      {userProfile.role === "provider_owner" && <ServiceSchedule mode="hospital" role="provider_owner"/>}
      <ProviderClient
        actor={userProfile}
        checkins={checkins || []}
        pendingReviewIds={(pendingReviews || []).map((r) => r.entity_id)}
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
