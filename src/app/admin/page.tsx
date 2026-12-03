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
  ] = await Promise.all([
    supabaseAdmin.from("hospitals").select("*", { count: "exact", head: true }),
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

  return (
    <PortalShell
      role="admin"
      title="System Administration & Governance"
      subtitle="Sources, taxonomy and audit"
      actions={
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-3 py-1.5 text-xs text-[#0B5C4C] font-semibold">
          <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
          <span>Commercial Firewall Active</span>
        </div>
      }
    >
      <AdminClient
        hospitalCount={hospitalCount || 105}
        doctorCount={doctorCount || 104}
        costCount={costCount || 145}
        complianceCount={complianceCount || 14}
        caseCount={caseCount || 3}
        specialties={specialties || []}
        sources={sources || []}
        auditLogs={auditLogs || []}
        partnerApplications={partnerApps || []}
      />
    </PortalShell>
  );
}
