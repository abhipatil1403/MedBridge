"use client";
import { uploadReport } from "@/lib/report-upload";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Case,
  Quote,
  CaseMessage,
  CaseStage,
  QuoteRequest,
} from "@/types/database";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  Calendar,
  DollarSign,
  Plane,
  ShieldCheck,
  Send,
  User,
  Plus,
  ArrowRight,
  UserSquare2,
  Sparkles,
  Truck,
  HelpCircle,
  AlertTriangle,
  X,
  Upload,
  Download,
  CheckSquare,
  FileCheck,
  MapPin,
  ExternalLink,
  MessageCircle,
  Bot,
  Scale,
  RefreshCw,
} from "lucide-react";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

const STAGES: { key: CaseStage; label: string }[] = [
  { key: "1_new_inquiry", label: "1. New Inquiry" },
  { key: "2_qualification", label: "2. Qualification" },
  { key: "3_options_shared", label: "3. Options Shared" },
  { key: "4_quote_requested", label: "4. Quote Requested" },
  { key: "5_quote_sent", label: "5. Quote Sent" },
  { key: "6_booking_confirmed", label: "6. Booking Confirmed" },
  { key: "7_travel_planning", label: "7. Travel Planning" },
  { key: "8_in_treatment", label: "8. In Treatment" },
  { key: "9_post_treatment_followup", label: "9. Post-Treatment Followup" },
  { key: "10_closed", label: "10. Closed" },
];

export function CaseWorkspaceClient({
  initialCase,
  initialQuotes,
  initialQuoteRequests = [],
  initialMessages,
  initialLogisticsTasks = [],
  initialDocuments = [],
  hospitals,
  doctors,
}: {
  initialCase: Case;
  initialQuotes: Quote[];
  initialQuoteRequests?: QuoteRequest[];
  initialMessages: CaseMessage[];
  initialLogisticsTasks?: any[];
  initialDocuments?: any[];
  hospitals: any[];
  doctors: any[];
}) {
  const [feedback, setFeedback] = useState("");
  const [currentCase, setCurrentCase] = useState<Case>(initialCase);
  const [quotes, setQuotes] = useState<Quote[]>(initialQuotes);

  // Live Supabase Realtime synchronization across all case lifecycle events
  useRealtimeSync([
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "case_messages",
    "case_documents",
    "visa_letters",
    "logistics_tasks",
  ]);
  const [quoteRequests, setQuoteRequests] =
    useState<QuoteRequest[]>(initialQuoteRequests);
  const [messages, setMessages] = useState<CaseMessage[]>(initialMessages);
  const [logisticsTasks, setLogisticsTasks] = useState<any[]>(
    initialLogisticsTasks,
  );
  const [documents, setDocuments] = useState<any[]>(initialDocuments);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Quote generator modal (Direct Quote)
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [selectedHospitalId, setSelectedHospitalId] = useState(
    hospitals[0]?.id || "",
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    doctors[0]?.id || "",
  );
  const [treatmentPlan, setTreatmentPlan] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [stayDays, setStayDays] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // RFQ Dispatch to Hospital IPD modal
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [rfqHospitalId, setRfqHospitalId] = useState(hospitals[0]?.id || "");
  const [rfqDoctorId, setRfqDoctorId] = useState("");
  const [rfqClinicalNotes, setRfqClinicalNotes] = useState(
    `Patient presents with ${currentCase.condition_summary}. Requesting official itemized package estimate, surgeon recommendation, and estimated inpatient stay.`,
  );
  const [dispatchingRfq, setDispatchingRfq] = useState(false);

  // Quote Verification Checklist Modal
  const [verifyingQuote, setVerifyingQuote] = useState<Quote | null>(null);
  const [chkInclusions, setChkInclusions] = useState(false);
  const [chkStay, setChkStay] = useState(false);
  const [chkPriceBenchmark, setChkPriceBenchmark] = useState(false);
  const [chkSpecialistReg, setChkSpecialistReg] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState("");
  const [submittingVerification, setSubmittingVerification] = useState(false);

  // Visa Request state
  const [requestingVisa, setRequestingVisa] = useState(false);

  // Next-Best-Questions state
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [nextQuestions, setNextQuestions] = useState<any>(null);

  // Ground Partner Dispatcher state (1-Click AI Ground Partner Dispatch)
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [dispatchingPartner, setDispatchingPartner] = useState(false);
  const [partnerDispatched, setPartnerDispatched] = useState<any>(null);

  // WhatsApp Simulator state
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [waPhone, setWaPhone] = useState(
    (currentCase.patient as any)?.phone || "+254 712 345 678",
  );
  const [waSenderName, setWaSenderName] = useState(
    (currentCase.patient as any)?.full_name || "International Patient",
  );
  const [waMessage, setWaMessage] = useState(
    "Hi Priya, we just received our Indian e-Medical Visa approval! Flight KQ-204 is confirmed for Nov 28.",
  );
  const [simulatingWa, setSimulatingWa] = useState(false);

  // Autonomous Case Orchestrator state (Step 1 -> 2 -> 3 Human-in-the-Loop Gate)
  const [orchestrating, setOrchestrating] = useState(false);
  const [orchestratorStep, setOrchestratorStep] = useState<string>("");
  const [showOrchestratorDrawer, setShowOrchestratorDrawer] = useState(false);
  const [orchestrationResult, setOrchestrationResult] = useState<any>(null);
  const [selectedRfqIndices, setSelectedRfqIndices] = useState<number[]>([
    0, 1, 2,
  ]);
  const [editableRfqNotes, setEditableRfqNotes] = useState<
    Record<number, string>
  >({});
  const [dispatchingAllRfqs, setDispatchingAllRfqs] = useState(false);

  // Review quote inclusions state
  const [auditingQuotes, setAuditingQuotes] = useState(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [editablePatientBrief, setEditablePatientBrief] = useState("");
  const [releasingBrief, setReleasingBrief] = useState(false);

  // Filter doctors by selected hospital if available
  const availableDoctorsForRfq = rfqHospitalId
    ? doctors.filter(
        (d) =>
          !d.primary_hospital_id || d.primary_hospital_id === rfqHospitalId,
      )
    : doctors;

  const handleStageChange = async (newStage: CaseStage) => {
    try {
      const res = await fetch("/api/cases/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id, nextStage: newStage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCurrentCase((prev) => ({ ...prev, ...data.case }));
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Stage update failed");
    }
  };
  const handleVisaStatusChange = async (status: string) => {
    if (status !== "requested") {
      setFeedback("The hospital issues the letter from its provider desk.");
      return;
    }
    try {
      const res = await fetch("/api/cases/request-visa-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCurrentCase((prev) => ({ ...prev, ...data.case }));
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Visa request failed");
    }
  };

  // Dispatch RFQ to Hospital IPD
  const handleSendRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dispatchingRfq) return;
    setDispatchingRfq(true);

    try {
      const res = await fetch("/api/quote-requests/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          hospitalId: rfqHospitalId,
          preferredDoctorId: rfqDoctorId || undefined,
          clinicalNotes: rfqClinicalNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to dispatch RFQ");
      }

      const hospObj = hospitals.find((h) => h.id === rfqHospitalId);
      const docObj = doctors.find((d) => d.id === rfqDoctorId);

      const newRfq: QuoteRequest = {
        id: data.quoteRequest?.id || `rfq-${Date.now()}`,
        case_id: currentCase.id,
        hospital_id: rfqHospitalId,
        requested_by_coordinator_id: currentCase.assigned_coordinator_id,
        clinical_notes_for_hospital: rfqClinicalNotes,
        preferred_doctor_id: rfqDoctorId || null,
        status: "pending_hospital",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        hospital: hospObj,
        preferred_doctor: docObj,
      };

      setQuoteRequests((prev) => [newRfq, ...prev]);
      setCurrentCase((prev) => ({ ...prev, stage: "4_quote_requested" }));
      setShowRfqModal(false);
      setFeedback(
        `Quote Request (RFQ) successfully dispatched to ${hospObj?.name || "hospital"} IPD desk!`,
      );
    } catch (err: any) {
      setFeedback("Error dispatching RFQ: " + err.message);
    } finally {
      setDispatchingRfq(false);
    }
  };

  // Verify and release draft quote to patient
  const handleVerifyQuote = async () => {
    if (!verifyingQuote || submittingVerification) return;
    if (!chkInclusions || !chkStay || !chkPriceBenchmark) {
      setFeedback(
        "Please check all critical clinical and pricing verification boxes before approving.",
      );
      return;
    }

    setSubmittingVerification(true);
    try {
      const res = await fetch("/api/quotes/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId: verifyingQuote.id,
          verificationNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to verify quote");
      }

      setQuotes((prev) =>
        prev.map((q) =>
          q.id === verifyingQuote.id
            ? { ...q, status: "sent", verified_at: new Date().toISOString() }
            : q,
        ),
      );
      setCurrentCase((prev) => ({ ...prev, stage: "5_quote_sent" }));
      setVerifyingQuote(null);
      setFeedback(
        "Hospital quote verified and released to patient! Patient can now review and accept in portal.",
      );
    } catch (err: any) {
      setFeedback("Verification error: " + err.message);
    } finally {
      setSubmittingVerification(false);
    }
  };

  // Request Visa Invitation Letter from Hospital
  const handleRequestVisaLetter = async () => {
    if (requestingVisa) return;
    setRequestingVisa(true);
    try {
      const res = await fetch("/api/cases/request-visa-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to request visa letter");

      setCurrentCase((prev) => ({
        ...prev,
        visa_invitation_status: "requested",
      }));
      setFeedback(
        "Medical Visa invitation letter requested from hospital! The hospital desk has been notified.",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setRequestingVisa(false);
    }
  };

  // 1-Click AI Ground Partner Dispatch
  const handle1ClickDispatchLogistics = async () => {
    if (dispatchingPartner) return;
    setDispatchingPartner(true);
    try {
      const res = await fetch("/api/cases/dispatch-logistics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to dispatch ground partner");

      if (data.tasks) {
        setLogisticsTasks(data.tasks);
      }
      setPartnerDispatched(data);
      setFeedback(
        "Ground partner successfully dispatched! Airport pickup & interpreter tasks created under DPDP privacy shield.",
      );
    } catch (err: any) {
      setFeedback("Dispatch error: " + err.message);
    } finally {
      setDispatchingPartner(false);
    }
  };

  // Simulate Inbound WhatsApp Message
  const handleSimulateWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (simulatingWa || !waMessage.trim()) return;
    setSimulatingWa(true);
    try {
      const res = await fetch("/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: waPhone,
          sender_name: waSenderName,
          message_text: waMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to simulate WhatsApp");

      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      setShowWhatsAppModal(false);
      setFeedback(
        "Simulated inbound WhatsApp reply successfully delivered to case timeline!",
      );
    } catch (err: any) {
      setFeedback("WhatsApp simulation error: " + err.message);
    } finally {
      setSimulatingWa(false);
    }
  };

  // Download document via signed URL
  const handleDownloadDoc = async (doc: any) => {
    if (doc.signedUrl) {
      window.open(doc.signedUrl, "_blank");
      return;
    }
    if (!doc.storage_path) {
      setFeedback(
        "No original file is available for this record. Request the file from the care team.",
      );
      return;
    }
    setDownloadingDocId(doc.id || doc.name);
    try {
      const res = await fetch("/api/vault/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: doc.storage_path }),
      });
      const data = await res.json();
      if (data.signedUrl) {
        window.open(data.signedUrl, "_blank");
      } else {
        setFeedback(
          "Could not generate signed download link: " +
            (data.error || "Check vault credentials"),
        );
      }
    } catch (err: any) {
      setFeedback("Error fetching signed download URL: " + err.message);
    } finally {
      setDownloadingDocId(null);
    }
  };

  // Upload file to case-vault
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingDoc) return;

    setUploadingDoc(true);
    try {
      const data = await uploadReport(file, currentCase.id, "other", true);

      if (data.document) {
        setDocuments((prev) => [
          { ...data.document, signedUrl: data.signedUrl },
          ...prev,
        ]);
      }
      setFeedback(`File "${file.name}" saved to the document vault.`);
    } catch (err: any) {
      setFeedback("Upload error: " + err.message);
    } finally {
      setUploadingDoc(false);
      e.target.value = "";
    }
  };

  // Generate Stage-Aware Next-Best-Questions
  const handleFetchNextQuestions = async () => {
    setGeneratingQuestions(true);
    try {
      const res = await fetch("/api/ai/next-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage: currentCase.stage,
          condition_summary: currentCase.condition_summary,
          target_specialty: currentCase.target_specialty,
          current_notes: `Patient tier: ${currentCase.tier}. Destination: ${currentCase.preferred_cities?.join(", ")}.`,
        }),
      });
      const data = await res.json();
      setNextQuestions(data);
    } catch (e: any) {
      setFeedback("Error fetching next questions: " + e.message);
    } finally {
      setGeneratingQuestions(false);
    }
  };

  const handleCreateDirectQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;
    setSubmittingQuote(true);
    try {
      const res = await fetch("/api/quotes/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          hospitalId: selectedHospitalId,
          doctorId: selectedDoctorId || null,
          treatmentPlanSummary: treatmentPlan,
          amountUsd: Number(quoteAmount),
          stayDays: Number(stayDays),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setQuotes((prev) => [data.quote, ...prev]);
      setShowQuoteModal(false);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Quote creation failed");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sendingMsg) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/cases/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id, text: newMessage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages((prev) => [...prev, data.message]);
      setNewMessage("");
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Message failed");
    } finally {
      setSendingMsg(false);
    }
  };

  // Autonomous Case Orchestrator: Step 1 & 2 (Clinical Synthesis + 3 Tailored RFQs)
  const handleRunAutonomousOrchestrator = async () => {
    if (orchestrating) return;
    setOrchestrating(true);
    setShowOrchestratorDrawer(true);
    setOrchestratorStep(
      "Step 1: Reading uploaded clinical reports & intake notes...",
    );

    const stepTimer = setTimeout(() => {
      setOrchestratorStep(
        "Step 2: Matching top 3 JCI/NABH hospitals & drafting tailored RFQs...",
      );
    }, 900);

    try {
      const res = await fetch("/api/ai/orchestrate-case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id, action: "synthesize" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to orchestrate case");

      setOrchestrationResult(data);
      const rfqs = data.staged_rfqs || [];
      setSelectedRfqIndices(rfqs.map((_: any, i: number) => i));
      const notesMap: Record<number, string> = {};
      rfqs.forEach((r: any, i: number) => {
        notesMap[i] = r.clinicalNotes || "";
      });
      setEditableRfqNotes(notesMap);
      setOrchestratorStep("Step 3: Human-in-the-Loop Gate Ready for Approval");
    } catch (err: any) {
      setFeedback("Autonomous Orchestrator Error: " + err.message);
      setShowOrchestratorDrawer(false);
    } finally {
      clearTimeout(stepTimer);
      setOrchestrating(false);
    }
  };

  // Autonomous Case Orchestrator: Step 3 (Approve & Dispatch All Selected RFQs)
  const handleApproveAndDispatchAllRfqs = async () => {
    if (!orchestrationResult?.staged_rfqs || dispatchingAllRfqs) return;
    const selected = orchestrationResult.staged_rfqs
      .map((rfq: any, idx: number) =>
        selectedRfqIndices.includes(idx)
          ? {
              hospitalId: rfq.hospitalId,
              preferredDoctorId: rfq.preferredDoctorId || null,
              clinicalNotes: editableRfqNotes[idx] || rfq.clinicalNotes,
            }
          : null,
      )
      .filter(Boolean);

    if (selected.length === 0) {
      setFeedback("Please select at least 1 hospital RFQ to dispatch.");
      return;
    }

    setDispatchingAllRfqs(true);
    try {
      const res = await fetch("/api/ai/orchestrate-case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          action: "dispatch",
          selectedRfqs: selected,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dispatch failed");

      if (data.quoteRequests) {
        setQuoteRequests((prev) => {
          const existingIds = new Set(data.quoteRequests.map((d: any) => d.id));
          return [
            ...data.quoteRequests,
            ...prev.filter((p) => !existingIds.has(p.id)),
          ];
        });
      }
      setCurrentCase((prev) => ({ ...prev, stage: "4_quote_requested" }));
      setShowOrchestratorDrawer(false);
    } catch (err: any) {
      setFeedback("Error dispatching RFQs: " + err.message);
    } finally {
      setDispatchingAllRfqs(false);
    }
  };

  // Review quote inclusions
  const handleRunQuoteAudit = async () => {
    if (auditingQuotes || quotes.length === 0) return;
    setAuditingQuotes(true);
    setShowAuditDrawer(true);
    try {
      const res = await fetch("/api/ai/audit-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: currentCase.id, action: "audit" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Audit failed");
      setAuditResult(data);
      setEditablePatientBrief(data.patient_comparison_brief || "");
    } catch (err: any) {
      setFeedback("Quote Audit Error: " + err.message);
      setShowAuditDrawer(false);
    } finally {
      setAuditingQuotes(false);
    }
  };

  const handleReleaseComparisonBrief = async () => {
    if (releasingBrief) return;
    setReleasingBrief(true);
    try {
      const res = await fetch("/api/ai/audit-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          action: "release_brief",
          patientBrief: editablePatientBrief,
          quoteIds: quotes.map((q) => q.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Release failed");

      setQuotes((prev) =>
        prev.map((q) =>
          q.status === "draft" || q.status === "pending_verification"
            ? { ...q, status: "sent", verified_at: new Date().toISOString() }
            : q,
        ),
      );
      setCurrentCase((prev) => ({ ...prev, stage: "5_quote_sent" }));
      setShowAuditDrawer(false);
    } catch (err: any) {
      setFeedback("Error releasing comparison brief: " + err.message);
    } finally {
      setReleasingBrief(false);
    }
  };

  useEffect(() => setCurrentCase(initialCase), [initialCase]);
  useEffect(() => setQuotes(initialQuotes), [initialQuotes]);
  useEffect(
    () => setQuoteRequests(initialQuoteRequests),
    [initialQuoteRequests],
  );
  useEffect(() => setMessages(initialMessages), [initialMessages]);
  useEffect(
    () => setLogisticsTasks(initialLogisticsTasks),
    [initialLogisticsTasks],
  );
  useEffect(() => setDocuments(initialDocuments), [initialDocuments]);

  return (
    <div className="space-y-6">
      {feedback && (
        <p
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </p>
      )}
      {/* TOP COMMAND STRIP: Case Status & Quick Actions */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FAFAF9] text-[#0B5C4C] flex items-center justify-center font-medium">
            <UserSquare2 strokeWidth={1.35} className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-medium text-slate-900">
                {(currentCase.patient as any)?.full_name ||
                  "International Patient"}
              </h2>
              <span className="bg-blue-50 text-blue-800 text-sm font-medium px-2 py-0.5 rounded-full border border-blue-200">
                Tier: {currentCase.tier}
              </span>
              <span className="bg-[#FAFAF9] text-[#0B5C4C] text-sm font-medium px-2 py-0.5 rounded-full border border-[#0B5C4C]/20">
                {currentCase.target_specialty}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Case Ref:{" "}
              <strong className="text-slate-800 font-mono">
                {currentCase.case_number}
              </strong>{" "}
              · Passport Country:{" "}
              <strong className="text-slate-700">
                {currentCase.passport_country || "Not provided"}
              </strong>{" "}
              · Preferred City:{" "}
              <strong className="text-slate-700">
                {currentCase.preferred_cities?.join(", ") || "Delhi NCR"}
              </strong>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRfqModal(true)}
            className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
          >
            <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span>Dispatch RFQ to Hospital IPD</span>
          </button>

          <button
            type="button"
            onClick={() => setShowQuoteModal(true)}
            className="bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-800 px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
          >
            <Plus strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
            <span>Direct Binding Quote</span>
          </button>

          <button
            type="button"
            onClick={handle1ClickDispatchLogistics}
            disabled={dispatchingPartner}
            className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
          >
            <Truck strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span>
              {dispatchingPartner
                ? "Dispatching..."
                : "1-Click Ground Dispatch"}
            </span>
          </button>

          {process.env.NODE_ENV !== "production" && (
            <button
              type="button"
              onClick={() => setShowWhatsAppModal(true)}
              className="bg-[#25D366] hover:bg-[#1ebd5a] text-white px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <MessageCircle strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span>Simulate WhatsApp Inbound</span>
            </button>
          )}
        </div>
      </div>

      {/* AUTONOMOUS CASE ORCHESTRATOR ACTION BAR */}
      <div className="bg-gradient-to-r from-[#0B1F3A] via-[#13253e] to-[#163344] rounded-xl p-4 sm:p-5 border border-[#0B5C4C]/40 text-white  flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0B5C4C] flex items-center justify-center shrink-0 ">
            <Bot strokeWidth={1.35} className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-medium tracking-tight">
                Autonomous Case Orchestrator Agent
              </h3>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-sm font-medium px-2.5 py-0.5 rounded-full">
                Groq Multi-Step Workflow
              </span>
            </div>
            <p className="text-sm text-gray-300 mt-0.5">
              Review matched hospitals and approve RFQs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAutonomousOrchestrator}
          disabled={orchestrating}
          className="bg-[#0B5C4C] hover:bg-[#094A3D] disabled:opacity-60 text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition  shrink-0 cursor-pointer"
        >
          {orchestrating ? (
            <RefreshCw strokeWidth={1.35} className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles strokeWidth={1.35} className="w-4 h-4" />
          )}
          <span>
            {orchestrating
              ? "Orchestrating Case..."
              : "Run Autonomous Case Agent"}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUMN 1: Case Details & Journey Controls (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Clinical Case Profile */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
              <span className="text-sm font-medium uppercase tracking-wider text-[#0B5C4C]">
                Clinical Summary
              </span>
              <span className="text-sm font-medium text-slate-400">
                Intake Engine
              </span>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-slate-700 bg-slate-50 p-3.5 rounded-xl border leading-relaxed">
                {currentCase.condition_summary}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 border-t border-slate-200/80">
                  <span className="text-slate-400 block text-sm">
                    Target Specialty
                  </span>
                  <span className="font-medium text-slate-800">
                    {currentCase.target_specialty}
                  </span>
                </div>
                <div className="p-2.5 border-t border-slate-200/80">
                  <span className="text-slate-400 block text-sm">
                    Preferred Hub
                  </span>
                  <span className="font-medium text-slate-800">
                    {currentCase.preferred_cities?.join(", ") || "Delhi"}
                  </span>
                </div>
              </div>

              <div className="p-2.5 flex items-center justify-between border-t border-slate-200/80">
                <span className="text-slate-400 text-sm">Budget Target:</span>
                {currentCase.budget_min_usd != null ? (
                  <PriceDisplay
                    amount={currentCase.budget_min_usd}
                    maxAmount={currentCase.budget_max_usd ?? undefined}
                    className="font-medium text-slate-900"
                  />
                ) : (
                  <span>Not provided</span>
                )}
              </div>
            </div>
          </div>

          {/* 10-Stage Workflow Control */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm text-slate-900">
                Journey Stage Control
              </h4>
              <span className="text-sm text-slate-400">Active Stage</span>
            </div>
            <select
              value={currentCase.stage}
              onChange={(e) => handleStageChange(e.target.value as CaseStage)}
              className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            {/* Indian Medical Visa Section */}
            <div className="pt-3 border-t border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700">
                  e-Med Visa Invitation:
                </span>
                <span
                  className={`text-sm font-medium px-2 py-0.5 rounded-full uppercase ${
                    currentCase.visa_invitation_status === "issued"
                      ? "bg-emerald-100 text-emerald-800"
                      : currentCase.visa_invitation_status === "requested"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-gray-100 text-slate-600"
                  }`}
                >
                  {currentCase.visa_invitation_status?.replace("_", " ")}
                </span>
              </div>

              {currentCase.visa_letter_url ? (
                <a
                  href={currentCase.visa_letter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 p-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                >
                  <FileCheck
                    strokeWidth={1.35}
                    className="w-4 h-4 text-emerald-600"
                  />
                  <span>Download Issued Visa Letter</span>
                  <ExternalLink
                    strokeWidth={1.35}
                    className="w-3.5 h-3.5 ml-1"
                  />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestVisaLetter}
                  disabled={
                    requestingVisa ||
                    currentCase.visa_invitation_status === "requested"
                  }
                  className="w-full bg-[#FAFAF9] hover:bg-[#e0f7f2] border border-[#0B5C4C]/30 text-[#0B5C4C] p-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                >
                  <Plane strokeWidth={1.35} className="w-4 h-4" />
                  <span>
                    {requestingVisa
                      ? "Requesting..."
                      : "Request Visa Invitation from Hospital"}
                  </span>
                </button>
              )}
            </div>

            {/* Patient Travel / Arrival Details */}
            <div className="pt-3 border-t border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700">
                  Patient Arrival Schedule
                </span>
                <span className="text-sm text-slate-400">Flight & Hotel</span>
              </div>
              <div className="p-3 space-y-1.5 text-sm border-t border-slate-200/80">
                <div className="flex justify-between">
                  <span className="text-slate-400">Flight No:</span>
                  <strong className="text-slate-800">
                    {currentCase.arrival_flight_number || "Not provided"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Arrival Time:</span>
                  <strong className="text-slate-800">
                    {currentCase.arrival_datetime
                      ? new Date(currentCase.arrival_datetime).toLocaleString()
                      : "Not provided"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Companions:</span>
                  <strong className="text-slate-800">
                    {currentCase.companion_count ?? 1} Attendant
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Hotel Preference:</span>
                  <strong className="text-slate-800 truncate max-w-[150px]">
                    {currentCase.hotel_preference || "Hospital Guest House"}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Real Document Vault & Fast Upload */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-3 text-sm">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
              <div className="flex items-center gap-2">
                <FileText
                  strokeWidth={1.35}
                  className="w-4 h-4 text-[#0B5C4C]"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  Case Documents Vault ({documents.length})
                </h4>
              </div>
              <label
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    event.currentTarget.querySelector("input")?.click();
                  }
                }}
                className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-2.5 py-1 rounded-xl text-sm font-medium cursor-pointer transition flex items-center gap-1"
              >
                <Upload strokeWidth={1.35} className="w-3 h-3" />
                <span>{uploadingDoc ? "Uploading..." : "Upload"}</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  disabled={uploadingDoc}
                  onChange={handleFileUpload}
                  aria-label="Upload a case report"
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {documents.length > 0 ? (
                documents.map((d: any, idx: number) => (
                  <div
                    key={d.id || idx}
                    className="p-2.5 flex items-center justify-between gap-2 border-t border-slate-200/80"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 truncate text-sm">
                        {d.file_name || d.name}
                      </p>
                      <span className="text-sm text-[#0B5C4C] font-semibold uppercase">
                        {d.doc_category || "medical_record"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(d)}
                      disabled={downloadingDocId === (d.id || d.name)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 flex-shrink-0"
                      title="Download / View"
                    >
                      <Download
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5 text-[#0B5C4C]"
                      />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400 italic text-center py-2">
                  No documents in vault.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 2: RFQs, Verified Quotes & Patient Chat (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Section 1: Dispatched Quote Requests (RFQs to Hospital IPD) */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
              <div className="flex items-center gap-2">
                <Building2
                  strokeWidth={1.35}
                  className="w-4 h-4 text-[#0B5C4C]"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  Hospital RFQ Dispatches ({quoteRequests.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowRfqModal(true)}
                className="text-sm text-[#0B5C4C] font-medium hover:underline flex items-center gap-1"
              >
                <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
                <span>New RFQ</span>
              </button>
            </div>

            {quoteRequests.length > 0 ? (
              <div className="space-y-2.5">
                {quoteRequests.map((rfq) => (
                  <div
                    key={rfq.id}
                    className="p-3.5 space-y-2 text-sm border-t border-slate-200/80"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h5 className="font-medium text-slate-900">
                          {rfq.hospital?.name || "Accredited Hospital"}
                        </h5>
                        <p className="text-slate-500 text-sm">
                          Specialist:{" "}
                          {rfq.preferred_doctor?.full_name ||
                            "Hospital IPD Chief"}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-medium px-2 py-0.5 rounded-full ${
                          rfq.status === "quote_submitted"
                            ? "bg-emerald-100 text-emerald-800"
                            : rfq.status === "declined"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {rfq.status === "quote_submitted"
                          ? "✓ Quote Received"
                          : "⏳ Awaiting IPD Quote"}
                      </span>
                    </div>
                    {rfq.clinical_notes_for_hospital && (
                      <p className="text-sm text-slate-600 bg-white p-2 rounded-xl border border-slate-200/80 line-clamp-2">
                        {rfq.clinical_notes_for_hospital}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-sm text-slate-500 border-t border-slate-200/80">
                No RFQs dispatched yet. Click{" "}
                <strong>"Dispatch RFQ to Hospital IPD"</strong> above to send
                clinical summary to BLK-Max or Medanta.
              </div>
            )}
          </div>

          {/* Section 2: Hospital Quotes & Human Verification Flow */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <div className="flex items-center gap-2">
                <FileCheck
                  strokeWidth={1.35}
                  className="w-4 h-4 text-[#0B5C4C]"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  Hospital Quotes ({quotes.length})
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {quotes.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRunQuoteAudit}
                    disabled={auditingQuotes}
                    className="bg-[#0B1F3A] hover:bg-[#1c2f4d] text-white px-3 py-1.5 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {auditingQuotes ? (
                      <RefreshCw
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5 animate-spin"
                      />
                    ) : (
                      <Scale
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5 text-emerald-400"
                      />
                    )}
                    <span>Audit & Compare Quotes with AI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQuoteModal(true)}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3 py-1.5 rounded-xl text-sm font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
                  <span>Create Quote</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {quotes.map((q) => {
                const isDraft = q.status === "draft";
                const isSent = q.status === "sent";
                const isAccepted = q.status === "accepted";

                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-xl border space-y-2 text-sm transition ${
                      isDraft
                        ? "bg-amber-50/70 border-amber-300 ring-1 ring-amber-200"
                        : isAccepted
                          ? "bg-emerald-50/70 border-emerald-300"
                          : "bg-slate-50 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-medium text-slate-900">
                            {q.treatment_plan_summary}
                          </h5>
                          {isDraft && (
                            <span className="bg-amber-200 text-amber-900 text-sm font-medium uppercase px-2 py-0.5 rounded-full">
                              Draft from Hospital
                            </span>
                          )}
                          {isAccepted && (
                            <span className="bg-emerald-200 text-emerald-900 text-sm font-medium uppercase px-2 py-0.5 rounded-full">
                              Accepted by Patient
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 text-sm mt-0.5">
                          {q.hospital?.name || "Accredited Hospital"} · Doctor:{" "}
                          {q.doctor?.full_name || "Department Specialist"}
                        </p>
                      </div>
                      <PriceDisplay
                        amount={q.total_amount_usd}
                        className="font-medium text-[#0B5C4C] text-sm"
                      />
                    </div>

                    <div className="text-sm text-slate-500 flex items-center justify-between">
                      <span>
                        Stay: {q.estimated_stay_days} days · Status:{" "}
                        <strong className="uppercase text-slate-700">
                          {q.status}
                        </strong>
                      </span>
                      {q.verified_at && (
                        <span className="text-emerald-700 font-semibold">
                          ✓ Human Verified
                        </span>
                      )}
                    </div>

                    {/* If draft, display Human Verification CTA */}
                    {isDraft && (
                      <div className="pt-2 border-t border-amber-200 flex items-center justify-between">
                        <span className="text-sm text-amber-800 font-semibold">
                          ⚠️ Requires coordinator checklist review before
                          patient can view.
                        </span>
                        <button
                          type="button"
                          onClick={() => setVerifyingQuote(q)}
                          className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3 py-1.5 rounded-xl font-medium text-sm flex items-center gap-1"
                        >
                          <CheckSquare
                            strokeWidth={1.35}
                            className="w-3.5 h-3.5"
                          />
                          <span>Verify & Release to Patient</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Ground Logistics Tasks Display */}
          {logisticsTasks.length > 0 && (
            <div className="bg-white rounded-xl p-5 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                <div className="flex items-center gap-2">
                  <Truck
                    strokeWidth={1.35}
                    className="w-4 h-4 text-purple-600"
                  />
                  <h4 className="font-medium text-sm text-slate-900">
                    Active Ground Logistics ({logisticsTasks.length})
                  </h4>
                </div>
                <span className="bg-purple-100 text-purple-800 text-sm font-medium px-2 py-0.5 rounded-full">
                  DPDP Shielded
                </span>
              </div>

              <div className="space-y-2">
                {logisticsTasks.map((task: any) => (
                  <div
                    key={task.id}
                    className="bg-purple-50/50 p-3.5 rounded-xl border border-purple-200 text-sm space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-purple-900 capitalize">
                        {task.task_type?.replace("_", " ")}
                      </span>
                      <span className="bg-white text-purple-800 border border-purple-200 text-sm font-medium px-2 py-0.5 rounded-full uppercase">
                        {task.status}
                      </span>
                    </div>
                    <p className="text-slate-700 text-sm font-medium">
                      {task.pickup_or_venue_details}
                    </p>
                    <div className="text-sm text-slate-500 flex justify-between pt-1">
                      <span>
                        Scheduled:{" "}
                        {new Date(task.scheduled_at).toLocaleDateString()}
                      </span>
                      <span>Assigned Partner: Delhi Mobility Partner</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Messaging Box */}
          <div className="bg-white rounded-xl border border-slate-200/80 flex flex-col h-[350px] overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200/80 text-sm font-medium text-slate-800 flex items-center justify-between">
              <span>Encrypted Patient Conversation</span>
              <span className="text-sm text-slate-400 font-normal">
                Real-Time Chat
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-sm bg-[#FAFAF9]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl max-w-[85%] leading-relaxed ${
                    m.sender_type === "coordinator"
                      ? "bg-[#0B5C4C] text-white ml-auto rounded-tr-none"
                      : "bg-white text-slate-800 border rounded-tl-none"
                  }`}
                >
                  <div className="text-sm opacity-75 font-semibold mb-0.5">
                    {m.sender_type === "coordinator"
                      ? "You (Coordinator)"
                      : "Patient / Family"}
                  </div>
                  {m.message_text}
                </div>
              ))}
            </div>
            <form
              onSubmit={handleSendMessage}
              className="p-2.5 bg-white border-t border-slate-200/80 flex items-center gap-2"
            >
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Send guidance or updates to patient..."
                className="flex-1 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMessage.trim()}
                className="bg-[#0B5C4C] text-white p-2 rounded-xl"
              >
                <Send strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* COLUMN 3: Stage-Aware AI Copilot & Next-Best-Questions (3 Cols) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="bg-gradient-to-br from-[#0B1F3A] to-[#0B1F3A] rounded-xl p-5 text-white  space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-medium text-emerald-400">
                <Sparkles strokeWidth={1.35} className="w-4 h-4" />
                <span>Ops Clinical Copilot</span>
              </div>
              <span className="text-sm bg-white/10 px-2 py-0.5 rounded-full font-mono">
                Fast 20B
              </span>
            </div>

            <p className="text-gray-300 text-sm leading-relaxed">
              Find missing intake details.
            </p>

            <button
              type="button"
              onClick={handleFetchNextQuestions}
              disabled={generatingQuestions}
              className="w-full bg-[#0B5C4C] hover:bg-[#094A3D] text-white py-2 rounded-xl font-medium flex items-center justify-center gap-1.5 transition "
            >
              {generatingQuestions
                ? "Synthesizing..."
                : "Generate Next-Best-Questions"}
              <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
            </button>

            {nextQuestions && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="space-y-1.5">
                  <span className="font-medium text-emerald-300 text-sm block">
                    Questions to Ask Patient:
                  </span>
                  <ul className="space-y-1.5 text-gray-200 pl-4 list-disc text-sm">
                    {nextQuestions.next_best_questions?.map(
                      (q: string, i: number) => (
                        <li key={i}>{q}</li>
                      ),
                    )}
                  </ul>
                </div>

                {nextQuestions.missing_clinical_checklist && (
                  <div className="space-y-1 pt-1 border-t border-white/10">
                    <span className="font-medium text-amber-300 text-sm block">
                      Missing Clinical Checklist:
                    </span>
                    <ul className="space-y-1 text-gray-300 pl-4 list-disc text-sm">
                      {nextQuestions.missing_clinical_checklist.map(
                        (c: string, i: number) => (
                          <li key={i}>{c}</li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: RFQ Dispatch to Hospital IPD */}
      {showRfqModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Request a hospital quote"
          onClose={() => setShowRfqModal(false)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Building2
                  strokeWidth={1.35}
                  className="w-5 h-5 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-base text-slate-900">
                  Request a hospital quote
                </h3>
              </div>
              <button
                onClick={() => setShowRfqModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendRfq} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Accredited Hospital
                </label>
                <select
                  value={rfqHospitalId}
                  onChange={(e) => setRfqHospitalId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Preferred Specialist (Optional)
                </label>
                <select
                  value={rfqDoctorId}
                  onChange={(e) => setRfqDoctorId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                >
                  <option value="">
                    Any Senior Specialist in {currentCase.target_specialty}
                  </option>
                  {availableDoctorsForRfq.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Clinical Instructions & Notes for Hospital IPD
                </label>
                <textarea
                  rows={4}
                  required
                  value={rfqClinicalNotes}
                  onChange={(e) => setRfqClinicalNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="p-3 text-sm text-[#0B5C4C] border-t border-slate-200/80">
                ℹ️ Once dispatched, the hospital IPD desk will receive this
                inquiry in their Provider Portal to submit an itemized surgical
                quote.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRfqModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatchingRfq}
                  className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
                >
                  {dispatchingRfq
                    ? "Dispatching..."
                    : "Send RFQ to Hospital IPD"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 2: Human Verification Checklist Modal for Draft Quotes */}
      {verifyingQuote && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Verify hospital quote"
          onClose={() => setVerifyingQuote(null)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare
                  strokeWidth={1.35}
                  className="w-5 h-5 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-base text-slate-900">
                  Verify hospital quote
                </h3>
              </div>
              <button
                onClick={() => setVerifyingQuote(null)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 space-y-1 border-t border-slate-200/80">
              <div className="font-medium text-slate-900 text-sm">
                {verifyingQuote.treatment_plan_summary}
              </div>
              <div className="text-slate-600">
                Hospital:{" "}
                <strong>{verifyingQuote.hospital?.name || "Hospital"}</strong> ·
                Stay: {verifyingQuote.estimated_stay_days} days
              </div>
              <div className="font-medium text-[#0B5C4C] text-sm pt-0.5">
                Amount: ${verifyingQuote.total_amount_usd.toLocaleString()} USD
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="font-medium text-slate-800 block text-sm">
                Clinical Verification Requirements:
              </span>

              <label className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkInclusions}
                  onChange={(e) => setChkInclusions(e.target.checked)}
                  className="mt-0.5 accent-[#0B5C4C] w-4 h-4"
                />
                <span className="text-slate-800">
                  <strong>Inclusions match diagnosis:</strong> Surgeon fees, OT
                  charges, routine medications, and pre-op diagnostics are
                  explicitly accounted for.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkStay}
                  onChange={(e) => setChkStay(e.target.checked)}
                  className="mt-0.5 accent-[#0B5C4C] w-4 h-4"
                />
                <span className="text-slate-800">
                  <strong>Inpatient stay validated:</strong>{" "}
                  {verifyingQuote.estimated_stay_days} days is clinically
                  sufficient for post-op monitoring before flight clearance.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkPriceBenchmark}
                  onChange={(e) => setChkPriceBenchmark(e.target.checked)}
                  className="mt-0.5 accent-[#0B5C4C] w-4 h-4"
                />
                <span className="text-slate-800">
                  <strong>Fair Price Benchmark:</strong> Package price conforms
                  to regional standard without hidden patient surcharges.
                </span>
              </label>

              <label className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chkSpecialistReg}
                  onChange={(e) => setChkSpecialistReg(e.target.checked)}
                  className="mt-0.5 accent-[#0B5C4C] w-4 h-4"
                />
                <span className="text-slate-800">
                  <strong>Specialist credentials active:</strong> Lead surgeon
                  is verified on the State Medical Council registry.
                </span>
              </label>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Coordinator Verification Notes
              </label>
              <textarea
                rows={2}
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyingQuote(null)}
                className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyQuote}
                disabled={submittingVerification}
                className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2 rounded-xl font-medium "
              >
                {submittingVerification
                  ? "Releasing..."
                  : "Approve & Release to Patient"}
              </button>
            </div>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 3: Direct Quote Builder */}
      {showQuoteModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Prepare hospital quote"
          onClose={() => setShowQuoteModal(false)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-medium text-base text-slate-900">
                Prepare hospital quote
              </h3>
              <button
                onClick={() => setShowQuoteModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDirectQuote} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Select Hospital
                </label>
                <select
                  value={selectedHospitalId}
                  onChange={(e) => setSelectedHospitalId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Treatment / Procedure Plan
                </label>
                <input
                  type="text"
                  required
                  value={treatmentPlan}
                  onChange={(e) => setTreatmentPlan(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Total USD Package
                  </label>
                  <input
                    type="number"
                    required
                    value={quoteAmount}
                    onChange={(e) => setQuoteAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Hospital Stay (Days)
                  </label>
                  <input
                    type="number"
                    required
                    value={stayDays}
                    onChange={(e) => setStayDays(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuoteModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="bg-[#0B5C4C] text-white px-5 py-2 rounded-xl font-medium "
                >
                  Deliver Quote to Patient
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* MODAL 4: Simulate Incoming WhatsApp Message */}
      {showWhatsAppModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Test WhatsApp intake"
          onClose={() => setShowWhatsAppModal(false)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4 text-sm animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#25D366]/10 text-[#25D366] flex items-center justify-center font-medium">
                  <MessageCircle
                    strokeWidth={1.35}
                    className="w-5 h-5 text-[#25D366]"
                  />
                </div>
                <div>
                  <h3 className="font-medium text-base text-slate-900">
                    Test WhatsApp intake
                  </h3>
                  <p className="text-sm text-slate-500">
                    Demonstrate omnichannel message ingestion, deduplication &
                    emergency screener
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWhatsAppModal(false)}
                className="text-slate-400 p-1 cursor-pointer"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <span className="font-medium text-slate-600 text-sm block">
                Quick Template Replies:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setWaMessage(
                      "Hi Priya, our e-Medical Visa is approved! Flight KQ-204 arrives at Delhi T3 on Nov 28 at 4:30 AM.",
                    )
                  }
                  className="bg-gray-100 hover:bg-gray-200 text-slate-800 px-2.5 py-1 rounded-lg text-sm font-semibold transition cursor-pointer"
                >
                  ✈️ Visa Approved & Flight Info
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setWaMessage(
                      "Can you please ask Dr. Rajesh if my husband needs to stop aspirin before our flight to Delhi?",
                    )
                  }
                  className="bg-gray-100 hover:bg-gray-200 text-slate-800 px-2.5 py-1 rounded-lg text-sm font-semibold transition cursor-pointer"
                >
                  💊 Clinical Medication Query
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setWaMessage(
                      "Emergency: Patient experiencing sudden severe chest tightness and shortness of breath while packing.",
                    )
                  }
                  className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  🚨 Emergency Screener Test
                </button>
              </div>
            </div>

            <form onSubmit={handleSimulateWhatsApp} className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Sender Name
                  </label>
                  <input
                    type="text"
                    required
                    value={waSenderName}
                    onChange={(e) => setWaSenderName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#25D366] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Phone Number (E.164)
                  </label>
                  <input
                    type="text"
                    required
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#25D366] focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  WhatsApp Message Body
                </label>
                <textarea
                  rows={3}
                  required
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#25D366] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWhatsAppModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={simulatingWa}
                  className="bg-[#25D366] hover:bg-[#1ebd5a] text-white px-5 py-2 rounded-xl font-medium flex items-center gap-1.5  transition cursor-pointer"
                >
                  <MessageCircle strokeWidth={1.35} className="w-3.5 h-3.5" />
                  <span>
                    {simulatingWa ? "Delivering..." : "Fire Inbound WhatsApp"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}

      {/* DRAWER / MODAL 5: Autonomous Case Orchestrator Human-in-the-Loop Gate */}
      {showOrchestratorDrawer && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Care coordination ·"
          onClose={() => setShowOrchestratorDrawer(false)}
          widthClass="max-w-2xl"
          drawer
        >
          <div className="bg-white w-full max-w-2xl h-full overflow-y-auto p-6  flex flex-col justify-between space-y-5 text-sm">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0B5C4C] text-white flex items-center justify-center">
                    <Bot strokeWidth={1.35} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-base text-[#0B1F3A]">
                      Care coordination · {currentCase.case_number}
                    </h3>
                    <p className="text-sm text-[#0B5C4C] font-semibold">
                      {orchestratorStep}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOrchestratorDrawer(false)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
                >
                  <X strokeWidth={1.35} className="w-5 h-5" />
                </button>
              </div>

              {orchestrating ? (
                <div className="py-16 text-center space-y-3">
                  <RefreshCw
                    strokeWidth={1.35}
                    className="w-10 h-10 text-[#0B5C4C] animate-spin mx-auto"
                  />
                  <p className="font-medium text-sm text-[#0B1F3A]">
                    {orchestratorStep}
                  </p>
                  <p className="text-slate-500 max-w-md mx-auto">
                    Matching hospitals and drafting RFQs…
                  </p>
                </div>
              ) : orchestrationResult ? (
                <div className="space-y-5">
                  {/* Step 1: Clinical & Document Synthesis */}
                  <div className="p-4 space-y-2.5 border-t border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-[#0B5C4C] uppercase tracking-wider">
                        Step 1 · Clinical & Document Synthesis (
                        {orchestrationResult.documents_count || 0} Vault Files)
                      </span>
                      <span className="bg-white border border-[#0B5C4C]/20 text-[#0B1F3A] px-2.5 py-0.5 rounded-full font-medium text-sm">
                        {orchestrationResult.recommended_procedure}
                      </span>
                    </div>
                    <p className="text-slate-800 leading-relaxed">
                      {orchestrationResult.clinical_synthesis}
                    </p>

                    {orchestrationResult.missing_records?.length > 0 && (
                      <div className="pt-2 border-t border-[#0B5C4C]/15">
                        <span className="text-sm font-medium uppercase text-amber-800 block mb-1">
                          Suggested Follow-up Checklist:
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5 text-sm text-slate-700">
                          {orchestrationResult.missing_records.map(
                            (rec: string, rIdx: number) => (
                              <li key={rIdx}>{rec}</li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Step 2 & 3: Staged RFQs (Editable Human Review Gate) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-[#0B1F3A] uppercase tracking-wider">
                        Step 2 & 3 · Review & Approve Top 3 Staged RFQs
                      </span>
                      <span className="text-sm text-slate-500">
                        {selectedRfqIndices.length} of{" "}
                        {orchestrationResult.staged_rfqs?.length || 0} selected
                      </span>
                    </div>

                    {(orchestrationResult.staged_rfqs || []).map(
                      (rfq: any, idx: number) => {
                        const isSelected = selectedRfqIndices.includes(idx);
                        return (
                          <div
                            key={rfq.hospitalId || idx}
                            className={`rounded-xl border p-4 space-y-2.5 transition ${
                              isSelected
                                ? "border-[#0B5C4C] bg-white"
                                : "border-slate-200/80 bg-slate-50 opacity-65"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedRfqIndices((prev) => [
                                        ...prev,
                                        idx,
                                      ]);
                                    } else {
                                      setSelectedRfqIndices((prev) =>
                                        prev.filter((i) => i !== idx),
                                      );
                                    }
                                  }}
                                  className="mt-0.5 rounded text-[#0B5C4C] focus:ring-[#0B5C4C]"
                                />
                                <div>
                                  <div className="font-medium text-sm text-[#0B1F3A]">
                                    {rfq.hospitalName}
                                  </div>
                                  <div className="text-sm text-slate-500">
                                    {rfq.city} · {rfq.accreditations?.join("/")}{" "}
                                    ·{" "}
                                    {rfq.preferredDoctorName
                                      ? `Specialist: ${rfq.preferredDoctorName}`
                                      : "Department Chief"}
                                  </div>
                                </div>
                              </label>

                              <div className="text-right shrink-0">
                                <PriceDisplay
                                  amountUsd={rfq.minCostUsd}
                                  maxAmountUsd={rfq.maxCostUsd}
                                  size="xs"
                                  className="text-[#0B5C4C]"
                                />
                                <div className="text-sm text-slate-400">
                                  {rfq.matchedPackage}
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-slate-500 uppercase mb-1">
                                Tailored Clinical RFQ Brief (Editable before
                                dispatch):
                              </label>
                              <textarea
                                rows={3}
                                value={
                                  editableRfqNotes[idx] ?? rfq.clinicalNotes
                                }
                                onChange={(e) =>
                                  setEditableRfqNotes((prev) => ({
                                    ...prev,
                                    [idx]: e.target.value,
                                  }))
                                }
                                className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                              />
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {orchestrationResult && !orchestrating && (
              <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3 sticky bottom-0 bg-white">
                <span className="text-sm text-slate-500">
                  Human-in-the-Loop Gate: Dispatch updates{" "}
                  <code className="font-mono">quote_requests</code> & notifies
                  Hospital IPD live.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowOrchestratorDrawer(false)}
                    className="px-4 py-2 border border-slate-200/80 rounded-xl font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveAndDispatchAllRfqs}
                    disabled={
                      dispatchingAllRfqs || selectedRfqIndices.length === 0
                    }
                    className="bg-[#0B5C4C] hover:bg-[#094A3D] disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-1.5  cursor-pointer"
                  >
                    <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
                    <span>
                      {dispatchingAllRfqs
                        ? "Dispatching..."
                        : `Approve & Dispatch All ${selectedRfqIndices.length} RFQs`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </EditorialDialog>
      )}

      {/* DRAWER / MODAL 6: Review quote inclusions */}
      {showAuditDrawer && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Review quote inclusions"
          onClose={() => setShowAuditDrawer(false)}
          widthClass="max-w-3xl"
          drawer
        >
          <div className="bg-white w-full max-w-3xl h-full overflow-y-auto p-6  flex flex-col justify-between space-y-5 text-sm">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] text-emerald-400 flex items-center justify-center">
                    <Scale strokeWidth={1.35} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-base text-[#0B1F3A]">
                      Review quote inclusions
                    </h3>
                    <p className="text-sm text-slate-500">
                      Compare scope and exclusions.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuditDrawer(false)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
                >
                  <X strokeWidth={1.35} className="w-5 h-5" />
                </button>
              </div>

              {auditingQuotes ? (
                <div className="py-16 text-center space-y-3">
                  <RefreshCw
                    strokeWidth={1.35}
                    className="w-10 h-10 text-[#0B5C4C] animate-spin mx-auto"
                  />
                  <p className="font-medium text-sm text-[#0B1F3A]">
                    Auditing Hospital Proposals...
                  </p>
                  <p className="text-slate-500 max-w-md mx-auto">
                    Checking prices and exclusions…
                  </p>
                </div>
              ) : auditResult ? (
                <div className="space-y-5">
                  <div className="p-4 space-y-1 border-t border-slate-200/80">
                    <span className="text-sm font-medium uppercase tracking-wider text-[#0B5C4C]">
                      Executive Audit Findings
                    </span>
                    <p className="text-slate-800 leading-relaxed font-medium">
                      {auditResult.overall_findings}
                    </p>
                  </div>

                  {/* Normalized Quote Comparison Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {(auditResult.normalized_quotes || []).map(
                      (nq: any, idx: number) => (
                        <div
                          key={nq.quote_id || idx}
                          className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200/80">
                            <div>
                              <h4 className="font-medium text-sm text-[#0B1F3A]">
                                {nq.hospital_name}
                              </h4>
                              <p className="text-sm text-slate-500">
                                {nq.doctor_name} · {nq.stay_days}d Stay
                              </p>
                            </div>
                            <div className="text-right">
                              <PriceDisplay
                                amountUsd={nq.total_amount_usd}
                                size="sm"
                                className="text-[#0B5C4C]"
                              />
                              <div className="text-sm font-medium text-emerald-700">
                                Transparency: {nq.transparency_score || 85}/100
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-sm">
                            <span className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full font-medium">
                              {nq.benchmark_status || "Within Benchmark"}
                            </span>
                          </div>

                          {/* Hidden Exclusions Warnings */}
                          <div className="space-y-1.5">
                            <span className="text-sm font-medium uppercase text-amber-800 flex items-center gap-1">
                              <AlertTriangle
                                strokeWidth={1.35}
                                className="w-3 h-3 text-amber-600"
                              />
                              <span>
                                Hidden Exclusion Risks (
                                {nq.hidden_exclusions_warnings?.length || 0})
                              </span>
                            </span>
                            {nq.hidden_exclusions_warnings?.length > 0 ? (
                              <div className="space-y-1.5">
                                {nq.hidden_exclusions_warnings.map(
                                  (w: any, wIdx: number) => (
                                    <div
                                      key={wIdx}
                                      className={`p-2 rounded-xl border text-sm ${
                                        w.severity === "high"
                                          ? "bg-rose-50 border-rose-200 text-rose-900"
                                          : "bg-amber-50 border-amber-200 text-amber-900"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 font-medium">
                                        <span>{w.item}</span>
                                        <span className="uppercase text-sm px-1.5 py-0.2 rounded bg-white/80">
                                          {w.severity} risk
                                        </span>
                                      </div>
                                      <p className="text-sm opacity-85 mt-0.5">
                                        {w.note}
                                      </p>
                                    </div>
                                  ),
                                )}
                              </div>
                            ) : (
                              <p className="text-sm text-emerald-700 font-medium">
                                No major hidden exclusions flagged.
                              </p>
                            )}
                          </div>
                        </div>
                      ),
                    )}
                  </div>

                  {/* Unbiased Patient-Ready Comparison Brief */}
                  <div className="p-4 space-y-2 border-t border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-[#0B1F3A]">
                        Patient-Ready Comparison Brief (IMC Neutrality Checked)
                      </span>
                      <span className="text-sm text-slate-400">
                        Editable before release
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={editablePatientBrief}
                      onChange={(e) => setEditablePatientBrief(e.target.value)}
                      className="w-full bg-white border border-slate-200/80 rounded-xl p-3 text-sm text-slate-800 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none leading-relaxed"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {auditResult && !auditingQuotes && (
              <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3 sticky bottom-0 bg-white">
                <span className="text-sm text-slate-500">
                  Verifies all draft quotes, advances case to Quote Sent, and
                  delivers brief to Patient Portal.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAuditDrawer(false)}
                    className="px-4 py-2 border border-slate-200/80 rounded-xl font-semibold text-slate-700"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleReleaseComparisonBrief}
                    disabled={releasingBrief}
                    className="bg-[#0B5C4C] hover:bg-[#094A3D] disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-1.5  cursor-pointer"
                  >
                    <CheckCircle2 strokeWidth={1.35} className="w-4 h-4" />
                    <span>
                      {releasingBrief
                        ? "Releasing..."
                        : "Verify & Release Brief to Patient"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
