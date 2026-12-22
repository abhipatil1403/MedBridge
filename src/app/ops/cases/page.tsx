import {UiCopy} from "@/components/ui-copy";
import { EscalationDesk } from "@/components/escalation-desk";
import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { OpsCasesClient } from "./cases-client";
import { Case, QuoteRequest } from "@/types/database";
import { PortalShell } from "@/components/portal-shell";
import Link from "@/components/workspace-link";
import { PhoneCall } from "@/components/ui-icons";

export const revalidate = 0; // Dynamic ops pipeline

export default async function OpsCasesPage() {
  await requireRole(["coordinator", "case_manager", "admin"]);
  const [casesResult, requestsResult, tasksResult] = await Promise.all([
    supabaseAdmin
      .from("cases")
      .select(
        "*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)",
      )
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("quote_requests")
      .select(
        "*, hospital:hospitals(id, name, city), case:cases(id, case_number, target_specialty)",
      )
      .order("created_at", { ascending: true }),
    supabaseAdmin
      .from("logistics_tasks")
      .select("id, case_id, task_type, status"),
  ]);

  if (casesResult.error || requestsResult.error || tasksResult.error)
    throw new Error("Could not load the case queue. Please try again.");
  const cases = casesResult.data,
    quoteRequests = requestsResult.data,
    logisticsTasks = tasksResult.data;
  return (
    <PortalShell
      role="coordinator"
      title="Care operations"
      subtitle="Review new inquiries, coordinate hospital quotes and plan each next step."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/ops/copilot"
            className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition "
          >
            <PhoneCall strokeWidth={1.35} className="w-4 h-4" />
            <span><UiCopy value="Call intake"/></span>
          </Link>
        </div>
      }
    >
      <EscalationDesk />
      <OpsCasesClient
        initialCases={(cases || []) as Case[]}
        initialQuoteRequests={(quoteRequests || []) as QuoteRequest[]}
        initialLogisticsTasks={logisticsTasks || []}
      />
    </PortalShell>
  );
}
