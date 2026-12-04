import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ComplianceClient } from "./compliance-client";
import { PortalShell } from "@/components/portal-shell";
import { ShieldCheck } from "lucide-react";

export const revalidate = 0; // Dynamic

export default async function CompliancePage() {
  await requireRole(["compliance_reviewer", "admin"]);
  const [
    { data: reviews, error: reviewsError },
    { data: auditLogs, error: auditLogsError },
    { data: outcomeStats, error: outcomeStatsError },
  ] = await Promise.all([
    supabaseAdmin
      .from("compliance_reviews")
      .select("*")
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
    supabaseAdmin
      .from("outcome_statistics")
      .select("*, hospital:hospitals(name), doctor:doctors(full_name)")
      .limit(20),
  ]);
  if (reviewsError || auditLogsError || outcomeStatsError)
    throw new Error("Could not load review information. Please try again.");
  const [{ data: doctors }, { data: hospitals }] = await Promise.all([
    supabaseAdmin
      .from("doctors")
      .select("id,full_name")
      .in(
        "id",
        (reviews || [])
          .filter((r) => r.entity_type === "doctor")
          .map((r) => r.entity_id),
      ),
    supabaseAdmin
      .from("hospitals")
      .select("id,name")
      .in(
        "id",
        (reviews || [])
          .filter((r) => r.entity_type === "hospital")
          .map((r) => r.entity_id),
      ),
  ]);
  const names = new Map([
    ...(doctors || []).map((d) => [d.id, d.full_name] as const),
    ...(hospitals || []).map((h) => [h.id, h.name] as const),
  ]);
  return (
    <PortalShell
      role="compliance_reviewer"
      title="Profile reviews"
      subtitle="Review flagged wording and approve published information."
    >
      <ComplianceClient
        initialReviews={(reviews || []).map((r) => ({
          ...r,
          entity_name: names.get(r.entity_id) || null,
        }))}
        initialAuditLogs={auditLogs || []}
        initialOutcomeStats={outcomeStats || []}
      />
    </PortalShell>
  );
}
