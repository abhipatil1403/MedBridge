import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ComplianceClient } from "./compliance-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck } from "lucide-react";

export const revalidate = 0; // Dynamic

export default async function CompliancePage() {
  await requireRole(["compliance_reviewer", "admin"]);
  // Query all pending and resolved compliance reviews
  const { data: reviews, error: reviewsError } = await supabaseAdmin
    .from("compliance_reviews")
    .select("*")
    .order("created_at", { ascending: false });
  if (reviewsError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query audit logs
  const { data: auditLogs, error: auditLogsError } = await supabaseAdmin
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);
  if (auditLogsError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query outcome statistics for sign-off workbench
  const { data: outcomeStats, error: outcomeStatsError } = await supabaseAdmin
    .from("outcome_statistics")
    .select("*, hospital:hospitals(name), doctor:doctors(full_name)")
    .limit(20);
  if (outcomeStatsError)
    throw new Error("Could not load workspace information. Please try again.");

  return (
    <PortalShell
      role="compliance_reviewer"
      title="Regulatory Ethics & Compliance Workbench"
      subtitle="Catalog reviews and approvals"
      actions={
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-sm text-amber-900 font-medium">
          <ShieldCheck strokeWidth={1.35} className="w-4 h-4 text-amber-700" />
          <span>Clause 6.1 Active</span>
        </div>
      }
    >
      <ComplianceClient
        initialReviews={reviews || []}
        initialAuditLogs={auditLogs || []}
        initialOutcomeStats={outcomeStats || []}
      />
    </PortalShell>
  );
}
