import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { OpsCasesClient } from "./cases-client";
import { Case, QuoteRequest } from "@/types/database";
import { PortalShell } from "@/components/portal-shell";
import Link from "next/link";
import { PhoneCall } from "lucide-react";

export const revalidate = 0; // Dynamic ops pipeline

export default async function OpsCasesPage() {
  await requireRole(["coordinator", "case_manager", "admin"]);
  const [{ data: cases }, { data: quoteRequests }, { data: logisticsTasks }] =
    await Promise.all([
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

  return (
    <PortalShell
      role="coordinator"
      title="International Care Operations Pipeline"
      subtitle="10-stage case pipeline"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/ops/copilot"
            className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition shadow"
          >
            <PhoneCall strokeWidth={1.35} className="w-4 h-4" />
            <span>Launch Phone Copilot</span>
          </Link>
        </div>
      }
    >
      <OpsCasesClient
        initialCases={(cases || []) as Case[]}
        initialQuoteRequests={(quoteRequests || []) as QuoteRequest[]}
        initialLogisticsTasks={logisticsTasks || []}
      />
    </PortalShell>
  );
}
