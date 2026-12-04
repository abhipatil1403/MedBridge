import { accessibleCase, patientScope } from "@/lib/workflow";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CaseDetailClient } from "./case-detail-client";
import {
  Case,
  Quote,
  CaseMessage,
  Teleconsultation,
  QuoteRequest,
} from "@/types/database";
import { PortalShell } from "@/components/portal-shell";

export const revalidate = 0; // Dynamic

export default async function PatientCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    await accessibleCase(id);
  } catch {
    notFound();
  }

  // Query case
  const { data: currentCase, error: currentCaseError } = await supabaseAdmin
    .from("cases")
    .select(
      "*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)",
    )
    .eq("id", id)
    .maybeSingle();
  if (currentCaseError)
    throw new Error("Could not load workspace information. Please try again.");

  if (!currentCase) {
    notFound();
  }

  // Query quotes for this case
  const { data: quotes, error: quotesError } = await supabaseAdmin
    .from("quotes")
    .select("*, hospital:hospitals(*), doctor:doctors(*)")
    .eq("is_verified", true)
    .in("status", ["sent", "accepted", "declined"])
    .eq("case_id", id)
    .order("created_at", { ascending: false });
  if (quotesError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query teleconsultations for this case
  const { data: teleconsultations, error: teleconsultationsError } =
    await supabaseAdmin
      .from("teleconsultations")
      .select("*, doctor:doctors(*), hospital:hospitals(*)")
      .eq("case_id", id)
      .order("created_at", { ascending: false });
  if (teleconsultationsError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query quote requests for this case
  const { data: quoteRequests, error: quoteRequestsError } = await supabaseAdmin
    .from("quote_requests")
    .select("*, hospital:hospitals(*), preferred_doctor:doctors(*)")
    .eq("case_id", id)
    .order("created_at", { ascending: false });
  if (quoteRequestsError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query messages for this case
  const { data: messages, error: messagesError } = await supabaseAdmin
    .from("case_messages")
    .select("*")
    .eq("case_id", id)
    .order("created_at", { ascending: true });
  if (messagesError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query logistics tasks for this case
  const { data: tasks, error: tasksError } = await supabaseAdmin
    .from("logistics_tasks")
    .select("*")
    .eq("case_id", id)
    .order("scheduled_at", { ascending: true });
  if (tasksError)
    throw new Error("Could not load workspace information. Please try again.");

  // Query documents for this case
  const { data: documents, error: documentsError } = await supabaseAdmin
    .from("case_documents")
    .select("*")
    .eq("case_id", id)
    .order("created_at", { ascending: false });
  if (documentsError)
    throw new Error("Could not load workspace information. Please try again.");

  const scope = await patientScope();
  let otherCasesQuery = supabaseAdmin
    .from("cases")
    .select("id,case_number,target_specialty")
    .order("created_at", { ascending: false });
  otherCasesQuery = scope.patientId
    ? otherCasesQuery.eq("patient_id", scope.patientId)
    : otherCasesQuery.eq("guest_session_token", scope.guestToken!);
  const { data: caseList, error: caseListError } = await otherCasesQuery;
  if (caseListError) throw new Error("Could not load your case list.");
  return (
    <PortalShell
      role="patient"
      cases={caseList || []}
      title={currentCase.target_specialty || "Your case"}
      subtitle={currentCase.preferred_cities?.join(", ") || "Care journey"}
      caseNumber={currentCase.case_number}
      stage={`Stage: ${currentCase.stage?.replaceAll("_", " ")}`}
    >
      <CaseDetailClient
        initialCase={currentCase as Case}
        initialQuotes={(quotes || []) as Quote[]}
        initialTeleconsultations={
          (teleconsultations || []) as Teleconsultation[]
        }
        initialQuoteRequests={(quoteRequests || []) as QuoteRequest[]}
        initialMessages={(messages || []) as CaseMessage[]}
        initialTasks={tasks || []}
        initialDocuments={documents || []}
      />
    </PortalShell>
  );
}
