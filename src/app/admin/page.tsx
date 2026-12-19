import { AdminPulse } from "@/components/admin-pulse";
import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminClient } from "./admin-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck } from "@/components/ui-icons";

export const revalidate = 0;

export default async function AdminPage() {
  const actor = await requireRole(["admin"]);
  const [
    { count: hospitalCount },
    { count: doctorCount },
    { count: costCount },
    { count: complianceCount },
    { count: caseCount },
    { data: specialties },
    { data: sources },
    { data: auditLogs },
    { data: partnerApps },
  ] = await loadAdminData();

  async function loadAdminData() {
    const results = await Promise.all([
      supabaseAdmin
        .from("hospitals")
        .select("*", { count: "exact", head: true }),
      supabaseAdmin.from("doctors").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("cost_estimates")
        .select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("compliance_reviews")
        .select("*", { count: "exact", head: true }),
      supabaseAdmin.from("cases").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("specialties").select("*").order("name"),
      supabaseAdmin.from("source_registry").select("*"),
      supabaseAdmin
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40),
      supabaseAdmin
        .from("partner_applications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);
    if (results.some((r) => r.error))
      throw new Error(
        "Could not load administration information. Please try again.",
      );
    return results;
  }

  const summary = await Promise.all([
    supabaseAdmin
      .from("quote_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_hospital"),
    supabaseAdmin
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .eq("status", "draft"),
    supabaseAdmin
      .from("compliance_reviews")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabaseAdmin
      .from("logistics_tasks")
      .select("id", { count: "exact", head: true })
      .is("partner_id", null)
      .neq("status", "completed"),
    supabaseAdmin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "provider_owner")
      .eq("is_active", true),
    supabaseAdmin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "local_partner")
      .eq("is_active", true),
    supabaseAdmin
      .from("cases")
      .select(
        "id,case_number,stage,patient:user_profiles!cases_patient_id_fkey(full_name)",
      )
      .order("created_at", { ascending: false })
      .limit(8),
    supabaseAdmin
      .from("teleconsultations")
      .select(
        "id,hospital_id,status,starts_at,confirmed_slot,patient_subject_name,patient:user_profiles!patient_id(full_name),doctor:doctors(full_name)",
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  if (summary.some((r) => r.error))
    throw new Error("Could not load cross-portal activity.");
  const overview = {
    timezone: actor.timezone || "UTC",
    pendingRequests: summary[0].count || 0,
    draftQuotes: summary[1].count || 0,
    pendingReviews: summary[2].count || 0,
    unassignedTasks: summary[3].count || 0,
    providerAccounts: summary[4].count || 0,
    partnerAccounts: summary[5].count || 0,
    cases: summary[6].data || [],
    appointments: summary[7].data || [],
  };
  return (
    <PortalShell
      role="admin"
      title="Administration"
      subtitle="Manage directories, partner applications and account activity."
    >
      <AdminPulse/>
      <AdminClient
        overview={overview}
        hospitalCount={hospitalCount ?? 0}
        doctorCount={doctorCount ?? 0}
        costCount={costCount ?? 0}
        complianceCount={complianceCount ?? 0}
        caseCount={caseCount ?? 0}
        specialties={specialties || []}
        sources={sources || []}
        auditLogs={auditLogs || []}
        partnerApplications={partnerApps || []}
      />
    </PortalShell>
  );
}
