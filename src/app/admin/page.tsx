import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminClient } from "./admin-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck } from "lucide-react";

export const revalidate = 0;

export default async function AdminPage() {
  await requireRole(["admin"]);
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
        .limit(25),
    ]);
    if (results.some((r) => r.error))
      throw new Error(
        "Could not load administration information. Please try again.",
      );
    return results;
  }

  return (
    <PortalShell
      role="admin"
      title="Administration"
      subtitle="Manage directories, partner applications and account activity."
    >
      <AdminClient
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
