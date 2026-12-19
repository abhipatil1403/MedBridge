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

  const scope = await patientScope();
  let otherCasesQuery = supabaseAdmin
    .from("cases")
    .select("id,case_number,target_specialty")
    .order("created_at", { ascending: false });
  otherCasesQuery = scope.patientId
    ? otherCasesQuery.eq("patient_id", scope.patientId)
    : otherCasesQuery.eq("guest_session_token", scope.guestToken!);

  const [
    { data: currentCase, error: currentCaseError },
    { data: quotes, error: quotesError },
    { data: teleconsultations, error: teleconsultationsError },
    { data: quoteRequests, error: quoteRequestsError },
    { data: messages, error: messagesError },
    { data: tasks, error: tasksError },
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
      .eq("is_verified", true)
      .in("status", ["sent", "accepted", "declined"])
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("teleconsultations")
      .select("*, doctor:doctors(*), hospital:hospitals(*)")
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
      .from("case_documents")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    otherCasesQuery,
  ]);
  if (
    currentCaseError ||
    quotesError ||
    teleconsultationsError ||
    quoteRequestsError ||
    messagesError ||
    tasksError ||
    documentsError ||
    caseListError
  )
    throw new Error("Could not load your case. Please try again.");
  if (!currentCase) notFound();
  return (
    <PortalShell
      role="patient"
      cases={caseList || []}
      title={currentCase.target_specialty || "Your case"}
      subtitle={currentCase.preferred_cities?.join(", ") || "Care journey"}
      caseNumber={currentCase.case_number}
      stage={`Stage: ${currentCase.stage?.replaceAll("_", " ")}`}
    >
      {scope.patientId && <a className="editorial-button-outline mb-4" href={"/workspace/journey?case="+id}>Care journey, admissions &amp; expenses</a>}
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
