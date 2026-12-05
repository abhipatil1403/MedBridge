import { EscalationDesk } from "@/components/escalation-desk";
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

  const [
    { data: currentCase, error: currentCaseError },
    { data: quotes, error: quotesError },
    { data: quoteRequests, error: requestsError },
    { data: messages, error: messagesError },
    { data: logisticsTasks, error: logisticsError },
    { data: topHospitals, error: hospitalsError },
    { data: topDoctors, error: doctorsError },
    { data: documents, error: documentsError },
    { data: caseList, error: caseListError },
  ] = await Promise.all([
    supabaseAdmin
      .from("cases")
      .select(
        "*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabaseAdmin
      .from("quotes")
      .select("*, hospital:hospitals(*), doctor:doctors(*)")
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("quote_requests")
      .select("*, hospital:hospitals(*), preferred_doctor:doctors(*)")
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("case_messages")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: true }),
    supabaseAdmin
      .from("logistics_tasks")
      .select("*")
      .eq("case_id", id)
      .order("scheduled_at", { ascending: true }),
    supabaseAdmin
      .from("hospitals")
      .select("id, name, city, state, country, accreditations")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .order("name", { ascending: true })
      .limit(100),
    supabaseAdmin
      .from("doctors")
      .select(
        "id, full_name, specialty, primary_hospital_id, hospital_affiliation_name",
      )
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .order("full_name", { ascending: true })
      .limit(100),
    supabaseAdmin
      .from("case_documents")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("cases")
      .select("id,case_number,target_specialty")
      .order("updated_at", { ascending: false })
      .limit(40),
  ]);
  if (
    currentCaseError ||
    quotesError ||
    requestsError ||
    messagesError ||
    logisticsError ||
    hospitalsError ||
    doctorsError ||
    documentsError ||
    caseListError
  )
    throw new Error("Could not load the case workspace. Please try again.");
  if (!currentCase) notFound();
  return (
    <PortalShell
      role="coordinator"
      cases={caseList || []}
      title={(currentCase.patient as any)?.full_name || currentCase.case_number}
      subtitle={`${currentCase.target_specialty} · ${currentCase.preferred_cities?.join(", ") || "Destination not provided"}`}
      caseNumber={currentCase.case_number}
      stage={`Stage: ${currentCase.stage?.replaceAll("_", " ")}`}
    >
      <EscalationDesk caseId={id} />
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
