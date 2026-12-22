import {UiCopy} from "@/components/ui-copy";
import {TranslatedText} from "./translated-text";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/workflow";

const RETENTION_RULES: [string, string, string][] = [
  ["mb_pickup (pickup OTP codes)", "10 minutes expiry; cleared on completion/cancellation", "Automated (`mb-ephemeral` every 10 min)"],
  ["care_entries (live driver position)", "Up to 2 minutes active visibility", "Automated (`mb-ephemeral` every 10 min)"],
  ["mb_push (browser push subscriptions)", "Removed automatically when profile deactivated or HTTP 404/410", "Automated (`mb-ephemeral` + worker)"],
  ["patient_vault_documents", "Deleted on verified reviewer lease confirmation", "Manual compliance review"],
  ["Clinical, billing, audit & backup records", "Retained under separate reviewed retention schedule", "External / legal review"],
];

export async function SecurityAuditPanel() {
  await requireRole(["admin"]);
  const [profilesRes, grantsRes, privacyRes, auditRes, docEventsRes] = await Promise.all([
    db.from("user_profiles").select("role,is_active").limit(5000),
    db.from("caregiver_grants").select("revoked_at,expires_at").limit(2000),
    db.from("mb_privacy").select("state").limit(1000),
    db.from("audit_logs").select("action,created_at").in("action", ["dpdp_data_exported", "dpdp_deletion_requested", "partner_application_reviewed", "logistics_updated"]).order("created_at", { ascending: false }).limit(20),
    db.from("document_access_events").select("id", { count: "exact", head: true }),
  ]);

  const profiles = profilesRes.error ? [] : profilesRes.data || [];
  const activeCount = profiles.filter((p) => p.is_active).length;
  const inactiveCount = profiles.filter((p) => !p.is_active).length;
  const nowMs = Date.now();
  const grants = grantsRes.error ? [] : grantsRes.data || [];
  const activeGrants = grants.filter((g) => !g.revoked_at && (!g.expires_at || Date.parse(g.expires_at) > nowMs)).length;
  const revokedGrants = grants.filter((g) => !!g.revoked_at).length;
  const privacyRows = privacyRes.error ? [] : privacyRes.data || [];
  const pendingAuthRetries = privacyRows.filter((r) => r.state === "approved").length;
  const removedClosures = privacyRows.filter((r) => r.state === "removed").length;

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <summary className="cursor-pointer font-medium text-[#0B1F3A]"><TranslatedText text="Security and privacy"/></summary>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {[
          ["Active user profiles", activeCount],
          ["Deactivated profiles", inactiveCount],
          ["Active caregiver grants", activeGrants],
          ["Revoked caregiver grants", revokedGrants],
          ["Document access events logged", docEventsRes.count ?? "—"],
          ["Pending Auth removal retries", pendingAuthRetries],
          ["Completed sign-in removals", removedClosures],
          ["Recent privacy/audit entries", auditRes.data?.length || 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
            <p className="text-[#475569]">{label}</p>
            <p className="mt-1 text-xl font-medium text-[#0B1F3A]">{value}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto text-xs">
        <table className="w-full text-start">
          <thead>
            <tr className="border-b border-slate-200 text-[#475569]">
              <th className="py-1.5 pr-3"><UiCopy value="Data class"/></th>
              <th className="py-1.5 pr-3"><UiCopy value="Retention boundary"/></th>
              <th className="py-1.5"><UiCopy value="Enforcement"/></th>
            </tr>
          </thead>
          <tbody>
            {RETENTION_RULES.map(([dataClass, boundary, mode]) => (
              <tr key={dataClass} className="border-b border-slate-100">
                <td className="py-2 pr-3 font-medium text-[#0B1F3A]">{dataClass}</td>
                <td className="py-2 pr-3 text-[#475569]">{boundary}</td>
                <td className="py-2 text-[#475569]">{mode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
