import { requireRole } from "@/lib/workflow";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CaseWorkspaceClient } from "./case-workspace-client";
import { Case, Quote, CaseMessage, QuoteRequest } from "@/types/database";
import { PortalShell } from "@/components/portal-shell";

export const revalidate = 0; // Dynamic

export default async function OpsCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["coordinator", "case_manager", "admin"]);
  const { id } = await params;

  // Query case
  const { data: currentCase } = await supabaseAdmin
    .from("cases")
    .select(
      "*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!currentCase) {
    notFound();
  }

  // Query quotes
  const { data: quotes } = await supabaseAdmin
    .from("quotes")
    .select("*, hospital:hospitals(*), doctor:doctors(*)")
    .eq("case_id", id)
    .order("created_at", { ascending: false });

  // Query quote requests (RFQs sent to hospitals)
  const { data: quoteRequests } = await supabaseAdmin
    .from("quote_requests")
    .select("*, hospital:hospitals(*), preferred_doctor:doctors(*)")
    .eq("case_id", id)
    .order("created_at", { ascending: false });

  // Query messages
  const { data: messages } = await supabaseAdmin
    .from("case_messages")
    .select("*")
    .eq("case_id", id)
    .order("created_at", { ascending: true });

  // Query logistics tasks
  const { data: logisticsTasks } = await supabaseAdmin
    .from("logistics_tasks")
    .select("*")
    .eq("case_id", id)
    .order("scheduled_at", { ascending: true });

  // Query hospitals list for quote generator / RFQ dispatcher
  const { data: topHospitals } = await supabaseAdmin
    .from("hospitals")
    .select("id, name, city, state, country, accreditations")
    .order("name", { ascending: true })
    .limit(100);

  // Query doctors list for quote generator
  const { data: topDoctors } = await supabaseAdmin
    .from("doctors")
    .select(
      "id, full_name, specialty, primary_hospital_id, hospital_affiliation_name",
    )
    .order("full_name", { ascending: true })
    .limit(100);

  // Query case documents from vault
  const { data: documents } = await supabaseAdmin
    .from("case_documents")
    .select("*")
    .eq("case_id", id)
    .order("created_at", { ascending: false });

  return (
    <PortalShell
      role="coordinator"
      title={`Coordinator Workspace: ${currentCase.case_number}`}
      subtitle={`Patient: ${(currentCase.patient as any)?.full_name || "International Patient"} · Specialty: ${currentCase.target_specialty} · Preferred City: ${currentCase.preferred_cities?.join(", ") || "Delhi NCR"}`}
      caseNumber={currentCase.case_number}
      stage={`Stage: ${currentCase.stage?.replaceAll("_", " ")}`}
    >
      <CaseWorkspaceClient
        initialCase={currentCase as Case}
        initialQuotes={(quotes || []) as Quote[]}
        initialQuoteRequests={(quoteRequests || []) as QuoteRequest[]}
        initialMessages={(messages || []) as CaseMessage[]}
        initialLogisticsTasks={logisticsTasks || []}
        initialDocuments={documents || []}
        hospitals={topHospitals || []}
        doctors={topDoctors || []}
      />
    </PortalShell>
  );
}
