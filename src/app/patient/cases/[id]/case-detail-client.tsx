"use client";
import { uploadReport, responseJson } from "@/lib/report-upload";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Case,
  Quote,
  CaseMessage,
  CaseStage,
  Teleconsultation,
  QuoteRequest,
} from "@/types/database";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  Calendar,
  Plane,
  ShieldCheck,
  Send,
  User,
  Bot,
  Truck,
  Download,
  Upload,
  Phone,
  Sparkles,
  Users,
  HeartPulse,
  Star,
  AlertTriangle,
  X,
  FileCheck,
  Video,
  ExternalLink,
  MapPin,
  Check,
  ArrowRight,
} from "lucide-react";
import { PriceDisplay } from "@/components/price-display";
import { CheckoutModal } from "@/components/checkout-modal";
import { TravelBookingEngine } from "@/components/travel-booking-engine";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

const STAGES: { key: CaseStage; label: string; desc: string }[] = [
  { key: "1_new_inquiry", label: "1. Inquiry", desc: "Case submitted" },
  {
    key: "2_qualification",
    label: "2. Review",
    desc: "Doctors examining clinical notes",
  },
  {
    key: "3_options_shared",
    label: "3. Options",
    desc: "Specialist & hospital matches",
  },
  {
    key: "4_quote_requested",
    label: "4. Quoting",
    desc: "Hospital estimating packages",
  },
  {
    key: "5_quote_sent",
    label: "5. Quote Sent",
    desc: "Official quote delivered",
  },
  {
    key: "6_booking_confirmed",
    label: "6. Confirmed",
    desc: "Plan approved by patient",
  },
  {
    key: "7_travel_planning",
    label: "7. Travel",
    desc: "Visa request & travel planning",
  },
  {
    key: "8_in_treatment",
    label: "8. In Treatment",
    desc: "Surgery / recovery in hospital",
  },
  {
    key: "9_post_treatment_followup",
    label: "9. Followup",
    desc: "Post-op hotel stay & checkup",
  },
  {
    key: "10_closed",
    label: "10. Completed",
    desc: "Safe return & follow-up complete",
  },
];

export function CaseDetailClient({
  initialCase,
  initialQuotes,
  initialTeleconsultations = [],
  initialQuoteRequests = [],
  initialMessages,
  initialTasks,
  initialDocuments = [],
}: {
  initialCase: Case;
  initialQuotes: Quote[];
  initialTeleconsultations?: Teleconsultation[];
  initialQuoteRequests?: QuoteRequest[];
  initialMessages: CaseMessage[];
  initialTasks: any[];
  initialDocuments?: any[];
}) {
  const [feedback, setFeedback] = useState("");
  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "quotes"
    | "consultations"
    | "documents"
    | "logistics"
    | "recovery"
    | "review"
    | "messages"
  >("overview");
  const [currentCase, setCurrentCase] = useState<Case>(initialCase);
  const [quotes, setQuotes] = useState<Quote[]>(initialQuotes);
  const [teleconsultations, setTeleconsultations] = useState<
    Teleconsultation[]
  >(initialTeleconsultations);
  const [quoteRequests, setQuoteRequests] =
    useState<QuoteRequest[]>(initialQuoteRequests);
  const [messages, setMessages] = useState<CaseMessage[]>(initialMessages);
  const [documents, setDocuments] = useState<any[]>(initialDocuments);
  const [tasks, setTasks] = useState<any[]>(initialTasks);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [acceptingQuoteId, setAcceptingQuoteId] = useState<string | null>(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // Live Supabase Realtime synchronization across all case lifecycle events
  useRealtimeSync([
    "cases",
    "quotes",
    "teleconsultations",
    "case_messages",
    "case_documents",
    "visa_letters",
    "logistics_tasks",
  ]);

  // Travel Details Form State
  const [passportCountry, setPassportCountry] = useState(
    currentCase.passport_country || "",
  );
  const [companionCount, setCompanionCount] = useState(
    currentCase.companion_count?.toString() || "0",
  );
  const [flightNo, setFlightNo] = useState(
    currentCase.arrival_flight_number || "",
  );
  const [arrivalDatetime, setArrivalDatetime] = useState(
    currentCase.arrival_datetime
      ? new Date(currentCase.arrival_datetime).toISOString().slice(0, 16)
      : "",
  );
  const [hotelPreference, setHotelPreference] = useState(
    currentCase.hotel_preference || "",
  );
  const [savingTravel, setSavingTravel] = useState(false);
  const [travelSaved, setTravelSaved] = useState(false);

  // Document Organizer Modal State
  const [showDocModal, setShowDocModal] = useState(false);
  const [organizeWithAi, setOrganizeWithAi] = useState(false);
  const [docUploadMode, setDocUploadMode] = useState<"file" | "text">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docCategory, setDocCategory] = useState("other");
  const [docText, setDocText] = useState("");
  const [docFileName, setDocFileName] = useState("");
  const [docError, setDocError] = useState("");
  const [docNotice, setDocNotice] = useState("");
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [docResult, setDocResult] = useState<any>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Family Co-Decider Modal State (AUTH-4)
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [familyEmail, setFamilyEmail] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [familyRelation, setFamilyRelation] = useState("Spouse");
  const [familyInvited, setFamilyInvited] = useState(false);
  const [familySubmitting, setFamilySubmitting] = useState(false);
  const [familyError, setFamilyError] = useState("");

  // Recovery Check-in State
  const [recoveryNotes, setRecoveryNotes] = useState("");
  const [daysPostOp, setDaysPostOp] = useState(4);
  const [checkingRecovery, setCheckingRecovery] = useState(false);
  const [recoveryResult, setRecoveryResult] = useState<any>(null);

  // Review Submission State (TRUST-3)
  const [reviewHospital, setReviewHospital] = useState(
    initialQuotes[0]?.hospital?.name || "",
  );
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewResult, setReviewResult] = useState<any>(null);

  const currentStageIndex = STAGES.findIndex(
    (s) => s.key === currentCase.stage,
  );

  // Actionable Next-Step Banner Content
  const getNextStepInfo = () => {
    switch (currentCase.stage) {
      case "1_new_inquiry":
      case "2_qualification":
      case "3_options_shared":
        return {
          title: "Clinical Qualification & Specialist Matching in Progress",
          description:
            "Your inquiry is saved. Your assigned care team will review the information you provide and contact you about missing records and hospital options.",
          ctaText: "Chat with Coordinator",
          action: () => setActiveTab("messages"),
          badge: "Stage 1-3 Review",
          color: "bg-blue-50 border-blue-200 text-blue-900",
        };
      case "4_quote_requested":
        return {
          title: "Hospitals Evaluating Surgical Package Estimates",
          description: `Quote Requests (RFQs) have been dispatched to ${
            quoteRequests
              .map((r) => r.hospital?.name)
              .filter(Boolean)
              .join(", ") || "accredited hospitals"
          }. Official estimates expected within 24-48 hours.`,
          ctaText: "View Case Documents",
          action: () => setActiveTab("documents"),
          badge: "Stage 4 Quoting",
          color: "bg-amber-50 border-amber-200 text-amber-900",
        };
      case "5_quote_sent":
        return {
          title: "Compare Your Verified Hospital Surgical Quotes",
          description: `${quotes.filter((q) => q.status === "sent").length} official surgical packages have been verified by your coordinator. Compare inclusions and confirm your preferred hospital.`,
          ctaText: "Compare Quotes Below",
          action: () => setActiveTab("quotes"),
          badge: "Stage 5 Action Required",
          color: "bg-emerald-50 border-emerald-300 text-emerald-950",
        };
      case "6_booking_confirmed":
        return {
          title: "Booking Confirmed! Submit Travel Details for Visa Letter",
          description:
            "Your quote is accepted. Share passport country and travel plans so the booked hospital can prepare an invitation. The hospital must confirm admission and issue the letter.",
          ctaText: "Submit Flight & Visa Details",
          action: () => setActiveTab("logistics"),
          badge: "Stage 6 Confirmed",
          color: "bg-teal-50 border-teal-300 text-teal-950",
        };
      case "7_travel_planning":
        return {
          title: "Medical Visa & Airport Mobility Active",
          description: currentCase.visa_letter_url
            ? "Your hospital invitation letter is available below. Check dispatch details separately for confirmed ground arrangements."
            : "Visa invitation status and ground arrangements are tracked separately below. A letter is available only after the hospital issues it.",
          ctaText: "Download Visa Letter / View Driver",
          action: () => setActiveTab("logistics"),
          badge: "Stage 7 Travel Active",
          color: "bg-cyan-50 border-cyan-300 text-cyan-950",
        };
      case "8_in_treatment":
        return {
          title: "In Hospital Treatment & Recovery in India",
          description:
            "Welcome to India! Your hospital care desk and ground coordinator are in active contact with your family.",
          ctaText: "Contact Coordinator",
          action: () => setActiveTab("messages"),
          badge: "Stage 8 In Treatment",
          color: "bg-indigo-50 border-indigo-200 text-indigo-900",
        };
      case "9_post_treatment_followup":
        return {
          title: "Post-Operative Recovery Monitoring",
          description:
            "Resting in your hotel? Submit daily recovery symptoms below. Our safety engine detects any early signs of complication for clinical escalation.",
          ctaText: "Daily Recovery Check-in",
          action: () => setActiveTab("recovery"),
          badge: "Stage 9 Recovery",
          color: "bg-purple-50 border-purple-200 text-purple-900",
        };
      case "10_closed":
        return {
          title: "Care Journey Complete — Safe Return Home",
          description:
            "We hope you have experienced a seamless recovery! Please leave a review to assist other international patients.",
          ctaText: "Submit Patient Review",
          action: () => setActiveTab("review"),
          badge: "Stage 10 Complete",
          color: "bg-green-50 border-green-200 text-green-900",
        };
      default:
        return {
          title: "Medical Travel Journey in Progress",
          description:
            "Your assigned care team coordinates the next steps shown in this tracker.",
          ctaText: "View Case",
          action: () => setActiveTab("overview"),
          badge: "Active Journey",
          color: "bg-gray-50 border-gray-200 text-gray-900",
        };
    }
  };

  const nextStep = getNextStepInfo();

  // Save Patient Travel & Flight Details
  const handleSaveTravelDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTravel) return;
    setSavingTravel(true);

    try {
      const res = await fetch("/api/cases/travel-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          passportCountry,
          companionCount: parseInt(companionCount, 10) || 0,
          arrivalFlightNumber: flightNo,
          arrivalDatetime,
          hotelPreference,
        }),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to save travel details");

      setCurrentCase((prev) => ({
        ...prev,
        passport_country: passportCountry,
        companion_count: parseInt(companionCount, 10),
        arrival_flight_number: flightNo,
        arrival_datetime: arrivalDatetime,
        hotel_preference: hotelPreference,
        stage:
          prev.stage === "6_booking_confirmed"
            ? "7_travel_planning"
            : prev.stage,
      }));

      setTravelSaved(true);
      setFeedback(
        "Travel & flight details saved! Your coordinator and ground partner have been notified.",
      );
    } catch (err: any) {
      setFeedback("Error: " + err.message);
    } finally {
      setSavingTravel(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sendingMessage) return;
    setSendingMessage(true);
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
      setSendingMessage(false);
    }
  };

  const handleAcceptQuote = async (quote: Quote) => {
    if (acceptingQuoteId) return;
    setAcceptingQuoteId(quote.id);

    try {
      const res = await fetch("/api/quotes/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId: quote.id, caseId: currentCase.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to accept quote");
      }

      setCurrentCase((prev) => ({ ...prev, ...data.case }));

      setQuotes((prev) =>
        prev.map((q) => (q.id === quote.id ? { ...q, status: "accepted" } : q)),
      );

      setFeedback(
        "Quote Accepted! Booking confirmed and Medical Visa Invitation requested from the hospital.",
      );
    } catch (e: any) {
      setFeedback("Error accepting quote: " + e.message);
    } finally {
      setAcceptingQuoteId(null);
    }
  };

  // Download Document via Signed URL
  const handleDownloadDoc = async (doc: any) => {
    if (doc.signedUrl) {
      window.open(doc.signedUrl, "_blank");
      return;
    }
    setFeedback("");
    if (!doc.storage_path) {
      setFeedback(
        "This record has no downloadable file yet. Ask your care team to upload the original in Messages.",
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

  // Run Real Vault Upload & AI Document Pre-Organizer
  const handleAnalyzeDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (analyzingDoc) return;

    setAnalyzingDoc(true);
    setDocError("");
    setDocNotice("");
    try {
      if (docUploadMode === "file" && selectedFile) {
        const data = await uploadReport(
          selectedFile,
          currentCase.id,
          docCategory,
          organizeWithAi,
        );
        setDocNotice(
          data.analysisWarning || "Report uploaded and saved to your case.",
        );

        if (data.extraction) {
          setDocResult(data.extraction);
        }
        if (data.document) {
          setDocuments((prev) => [
            { ...data.document, signedUrl: data.signedUrl },
            ...prev,
          ]);
        }
        setSelectedFile(null);
      } else {
        if (!docText.trim()) {
          setDocError("Please paste clinical notes or choose a file.");
          setAnalyzingDoc(false);
          return;
        }

        const res = await fetch("/api/ai/analyze-document", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentText: docText,
            fileName: docFileName || "Clinical_Report_2026.txt",
            caseId: currentCase.id,
            uploadedBy: currentCase.patient_id,
          }),
        });
        const data = await responseJson(res);
        if (data.saved_document)
          setDocuments((prev) => [data.saved_document, ...prev]);
        if (data.extraction) {
          setDocResult(data.extraction);
        }
      }
    } catch (e: any) {
      setDocError(
        e.message || "The report could not be saved. Please try again.",
      );
    } finally {
      setAnalyzingDoc(false);
    }
  };

  // Recovery Check-in submit
  const handleRecoveryCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryNotes.trim() || checkingRecovery) return;

    setCheckingRecovery(true);
    try {
      const res = await fetch("/api/ai/recovery-checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          daysPostOp,
          symptomsText: recoveryNotes,
          specialty: currentCase.target_specialty,
        }),
      });
      const data = await res.json();
      setRecoveryResult(data.assessment);
    } catch (e: any) {
      setFeedback("Error in recovery check-in: " + e.message);
    } finally {
      setCheckingRecovery(false);
    }
  };

  // Review submission
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim() || submittingReview) return;

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/ai/moderate-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: currentCase.id,
          hospitalName: reviewHospital,
          rating: reviewRating,
          reviewText,
        }),
      });
      const data = await res.json();
      setReviewResult(data.moderation);
      if (data.moderation?.approved) {
        setFeedback("Thank you! Your verified review has been published.");
      } else {
        setFeedback(
          "Review moderated: Contains superlatives under Indian Medical Ethics. Queued for coordinator verification.",
        );
      }
    } catch (e: any) {
      setFeedback("Error submitting review: " + e.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => setCurrentCase(initialCase), [initialCase]);
  useEffect(() => setQuotes(initialQuotes), [initialQuotes]);
  useEffect(
    () => setQuoteRequests(initialQuoteRequests),
    [initialQuoteRequests],
  );
  useEffect(
    () => setTeleconsultations(initialTeleconsultations),
    [initialTeleconsultations],
  );
  useEffect(() => setMessages(initialMessages), [initialMessages]);
  useEffect(() => setTasks(initialTasks), [initialTasks]);
  useEffect(() => setDocuments(initialDocuments), [initialDocuments]);

  return (
    <div className="space-y-5">
      {feedback && (
        <p
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </p>
      )}
      {/* 1. COMPACT NEXT-STEP BANNER */}
      <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] font-medium text-sm uppercase px-2 py-0.5">
              {nextStep.badge}
            </span>
            <span className="text-sm font-mono font-semibold text-slate-500">
              {currentCase.case_number}
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-medium text-[#0B1F3A]">
            {nextStep.title}
          </h2>
          <p className="text-sm text-slate-500 max-w-2xl line-clamp-1">
            {nextStep.description}
          </p>
        </div>

        <button
          type="button"
          onClick={nextStep.action}
          className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-lg font-semibold text-sm inline-flex items-center gap-1.5 transition shrink-0 cursor-pointer"
        >
          <span>{nextStep.ctaText}</span>
          <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. HORIZONTAL 10-STAGE HAIRLINE STEPPER (1 to 10) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-sm uppercase tracking-wider text-[#0B1F3A]">
              10-Stage Care Journey
            </h3>
            <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] text-sm font-medium px-2 py-0.5">
              Stage {currentStageIndex + 1} / 10
            </span>
          </div>

          <div className="flex items-center gap-2">
            {currentCase.payment_status === "paid" ? (
              <button
                type="button"
                onClick={() => setShowCheckoutModal(true)}
                className="rounded-lg border border-[#0B5C4C]/30 bg-[#0B5C4C]/8 text-[#0B5C4C] px-2.5 py-1 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileCheck strokeWidth={1.35} className="w-3.5 h-3.5" />
                <span>{currentCase.tier} Active</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowCheckoutModal(true)}
                className="rounded-lg bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-2.5 py-1 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
                <span>Upgrade Tier ($99)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFamilyModal(true)}
              className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] hover:border-[#0B5C4C] px-2.5 py-1 text-sm font-semibold text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer"
            >
              <Users
                strokeWidth={1.35}
                className="w-3.5 h-3.5 text-[#0B5C4C]"
              />
              <span>Family Access</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-5 lg:grid-cols-10 gap-1.5">
          {STAGES.map((s, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            return (
              <div
                key={s.key}
                className={`rounded-lg border px-2 py-2 text-center transition ${
                  isCurrent
                    ? "bg-[#0B5C4C] text-white border-[#0B5C4C]"
                    : isCompleted
                      ? "bg-[#0B5C4C]/8 text-[#0B5C4C] border-[#0B5C4C]/25"
                      : "bg-[#FAFAF9] text-slate-400 border-slate-200/60"
                }`}
                title={s.desc}
              >
                <div className="text-sm font-mono font-medium">
                  {isCompleted ? "✓" : idx + 1}
                </div>
                <div className="text-sm font-semibold truncate mt-0.5">
                  {s.label.replace(/^\d+\.\s*/, "")}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 2-COLUMN SPLIT WORKSPACE (Left 65% Tabbed Panels | Right 35% Unified Timeline & Action Checklist) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {/* TABS NAVIGATION */}
          <div className="flex items-center gap-1.5 border-b border-slate-200/80 overflow-x-auto text-sm font-semibold">
            {[
              { key: "overview", label: "Clinical Brief" },
              { key: "quotes", label: `Quotes (${quotes.length})` },
              {
                key: "consultations",
                label: `Consults (${teleconsultations.length})`,
              },
              { key: "documents", label: `Documents (${documents.length})` },
              { key: "logistics", label: `Visa & Travel (${tasks.length})` },
              { key: "recovery", label: "Recovery" },
              { key: "review", label: "Review" },
              { key: "messages", label: `Chat (${messages.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-2.5 px-3 rounded-t-lg transition border-b-2 flex-shrink-0 cursor-pointer ${
                  activeTab === tab.key
                    ? "border-[#0B5C4C] text-[#0B5C4C] bg-white font-medium"
                    : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white p-6 rounded-xl border border-slate-200/80  space-y-5">
                <div>
                  <h3 className="font-medium text-base text-slate-900">
                    Clinical Intake Summary
                  </h3>
                  <p className="text-sm text-slate-500">
                    Verified by MedBridge AI Triage Engine
                  </p>
                </div>

                <div className="p-4 text-sm sm:text-sm text-slate-700 leading-relaxed border-t border-slate-200/80">
                  {currentCase.condition_summary}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm pt-1">
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Target Specialty
                    </span>
                    <span className="font-medium text-slate-900">
                      {currentCase.target_specialty}
                    </span>
                  </div>
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Preferred Hub
                    </span>
                    <span className="font-medium text-slate-900">
                      {currentCase.preferred_cities?.join(", ") || "Delhi NCR"}
                    </span>
                  </div>
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Review priority
                    </span>
                    <span className="font-medium text-emerald-700 uppercase">
                      {currentCase.urgency_level === "routine"
                        ? "Standard queue / not clinically triaged"
                        : currentCase.urgency_level}
                    </span>
                  </div>
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Estimated Budget
                    </span>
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
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Passport Country
                    </span>
                    <span className="font-medium text-slate-900">
                      {currentCase.passport_country || "Not provided"}
                    </span>
                  </div>
                  <div className="p-3.5 border-t border-slate-200/80">
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Medical Visa Status
                    </span>
                    <span className="font-medium text-[#0B5C4C] uppercase">
                      {currentCase.visa_invitation_status === "not_requested"
                        ? "Not requested / available after booking"
                        : currentCase.visa_invitation_status?.replaceAll(
                            "_",
                            " ",
                          )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white p-6 rounded-xl border border-slate-200/80  space-y-4">
                  <h3 className="font-medium text-sm text-slate-900">
                    Dedicated Care Coordinator
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#f0fdfa] text-[#0B5C4C] flex items-center justify-center font-medium">
                      <User strokeWidth={1.35} className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-slate-900">
                        {currentCase.coordinator?.full_name || "Your care team"}
                      </h4>
                      <p className="text-sm text-slate-500">
                        Case coordination
                      </p>
                      <p className="text-sm text-[#0B5C4C] font-semibold">
                        Updates in your case messages
                      </p>
                    </div>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("messages")}
                      className="w-full bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-1.5 transition "
                    >
                      <Phone strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span>Message care team</span>
                    </button>
                  </div>
                </div>

                <div className="bg-emerald-50/70 p-5 rounded-xl border border-emerald-200/80 space-y-2 text-sm">
                  <div className="flex items-center gap-1.5 font-medium text-emerald-900">
                    <ShieldCheck
                      strokeWidth={1.35}
                      className="w-4 h-4 text-[#0B5C4C]"
                    />
                    <span>Commercial Firewall Active</span>
                  </div>
                  <p className="text-emerald-800 text-sm leading-relaxed">
                    Review credentials and accreditations.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUOTES & SIDE-BY-SIDE COMPARISON */}
          {activeTab === "quotes" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-base text-slate-900">
                    Verified Hospital Surgical Quotes ({quotes.length})
                  </h3>
                  <p className="text-sm text-slate-500">
                    Check inclusions and exclusions before accepting.
                  </p>
                </div>
              </div>

              {quotes.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {quotes.map((q) => {
                    const isAccepted = q.status === "accepted";
                    const isDraft = q.status === "draft";

                    return (
                      <div
                        key={q.id}
                        className={`bg-white rounded-xl p-6 sm:p-7 border  space-y-5 flex flex-col justify-between transition ${
                          isAccepted
                            ? "border-emerald-400 ring-2 ring-emerald-200 bg-[#f0fdfa]/20"
                            : isDraft
                              ? "border-amber-200 opacity-90"
                              : "border-slate-200/80 hover:border-slate-200/80"
                        }`}
                      >
                        <div className="space-y-4">
                          {/* Hospital & Package Header */}
                          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/80">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-sm font-medium px-2 py-0.5 rounded-full ${
                                    isAccepted
                                      ? "bg-emerald-100 text-emerald-800"
                                      : isDraft
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-[#f0fdfa] text-[#0B5C4C] border border-[#0B5C4C]/20"
                                  }`}
                                >
                                  {isAccepted
                                    ? "✓ Selected Hospital"
                                    : isDraft
                                      ? "Under Clinical Review"
                                      : "Verified Binding Quote"}
                                </span>
                              </div>
                              <h4 className="text-base sm:text-lg font-medium text-slate-900 mt-1">
                                {q.hospital?.name || "Accredited Hospital"}
                              </h4>
                              <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin
                                  strokeWidth={1.35}
                                  className="w-3 h-3 text-slate-400"
                                />
                                <span>
                                  {q.hospital?.city || "Delhi NCR"}, India
                                </span>
                                <span className="text-emerald-700 font-medium ml-1">
                                  · JCI / NABH
                                </span>
                              </p>
                            </div>

                            <div className="text-right">
                              <div className="text-sm text-slate-400 uppercase font-medium">
                                Total Cost
                              </div>
                              <PriceDisplay
                                amount={q.total_amount_usd}
                                className="text-xl sm:text-2xl font-medium text-[#0B5C4C]"
                              />
                              <div className="text-sm text-slate-500 font-medium">
                                {q.estimated_stay_days} Days Stay
                              </div>
                            </div>
                          </div>

                          {/* Procedure Summary */}
                          <div className="p-3 text-sm border-t border-slate-200/80">
                            <span className="text-slate-400 block text-sm font-semibold">
                              Procedure Plan:
                            </span>
                            <strong className="text-slate-900 block mt-0.5">
                              {q.treatment_plan_summary}
                            </strong>
                            {q.doctor && (
                              <div className="text-slate-600 text-sm mt-1">
                                Lead Surgeon:{" "}
                                <strong>{q.doctor.full_name}</strong> (
                                {q.doctor.specialty})
                              </div>
                            )}
                          </div>

                          {/* Inclusions Checklist */}
                          <div className="space-y-1.5 text-sm">
                            <span className="font-medium text-slate-800 text-sm flex items-center gap-1">
                              <CheckCircle2
                                strokeWidth={1.35}
                                className="w-3.5 h-3.5 text-[#0B5C4C]"
                              />
                              <span>Package Inclusions:</span>
                            </span>
                            <ul className="space-y-1 pl-4 list-disc text-slate-700 text-sm">
                              {q.inclusions?.map((inc, i) => (
                                <li key={i}>{inc}</li>
                              ))}
                            </ul>
                          </div>

                          {/* Exclusions Checklist */}
                          {q.exclusions && q.exclusions.length > 0 && (
                            <div className="space-y-1 text-sm pt-1 border-t border-slate-200/80">
                              <span className="font-medium text-slate-500 text-sm">
                                Exclusions:
                              </span>
                              <ul className="space-y-0.5 pl-4 list-disc text-slate-500 text-sm">
                                {q.exclusions.map((exc, i) => (
                                  <li key={i}>{exc}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* Action Button */}
                        <div className="pt-3 border-t border-slate-200/80">
                          {!isAccepted ? (
                            <button
                              type="button"
                              onClick={() => handleAcceptQuote(q)}
                              disabled={acceptingQuoteId === q.id || isDraft}
                              className="w-full bg-[#0B5C4C] hover:bg-[#0B5C4C] disabled:bg-gray-200 disabled:text-slate-500 text-white py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition  cursor-pointer"
                            >
                              <CheckCircle2
                                strokeWidth={1.35}
                                className="w-4 h-4"
                              />
                              <span>
                                {acceptingQuoteId === q.id
                                  ? "Confirming Selection..."
                                  : isDraft
                                    ? "Coordinator Reviewing"
                                    : "Select Hospital & Confirm Booking"}
                              </span>
                            </button>
                          ) : (
                            <div className="flex items-center justify-center gap-2 text-emerald-800 bg-emerald-50 py-2.5 rounded-xl text-sm font-medium border border-emerald-200">
                              <CheckCircle2
                                strokeWidth={1.35}
                                className="w-4 h-4 text-[#0B5C4C]"
                              />
                              <span>Selected & Confirmed · Visa Requested</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white p-12 text-center rounded-xl border border-slate-200/80 text-slate-500 space-y-2">
                  <Building2
                    strokeWidth={1.35}
                    className="w-10 h-10 text-gray-300 mx-auto"
                  />
                  <h4 className="font-medium text-base text-slate-800">
                    Quotes In Preparation
                  </h4>
                  <p className="text-sm max-w-sm mx-auto">
                    Awaiting hospital quotes.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TELECONSULTATIONS & SECOND OPINIONS */}
          {activeTab === "consultations" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-medium text-base text-slate-900">
                    Specialist Teleconsultations & Written Opinions (
                    {teleconsultations.length})
                  </h3>
                  <p className="text-sm text-slate-500">
                    Join live video consults with Indian surgeons from home
                    before traveling.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition  cursor-pointer"
                >
                  <Video strokeWidth={1.35} className="w-3.5 h-3.5" />
                  <span>Request New Video Consult</span>
                </button>
              </div>

              {teleconsultations.length > 0 ? (
                <div className="space-y-4">
                  {teleconsultations.map((tc) => {
                    const isConfirmed = tc.status === "confirmed";
                    const isCompleted = tc.status === "completed";

                    return (
                      <div
                        key={tc.id}
                        className="bg-white rounded-xl p-6 border border-slate-200/80  space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3 border-b border-slate-200/80">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-base text-slate-900 capitalize">
                                {tc.consult_type?.replace("_", " ") ||
                                  "Video Consultation"}
                              </span>
                              <span
                                className={`text-sm font-medium px-2 py-0.5 rounded-full ${
                                  isCompleted
                                    ? "bg-emerald-100 text-emerald-800"
                                    : isConfirmed
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {tc.status?.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mt-1">
                              Doctor:{" "}
                              <strong>
                                {tc.doctor?.full_name || "Senior Specialist"}
                              </strong>{" "}
                              ({tc.doctor?.specialty}) · Hospital:{" "}
                              <strong>
                                {tc.hospital?.name || "Hospital not specified"}
                              </strong>
                            </p>
                          </div>

                          <div className="text-right">
                            <div className="text-sm text-slate-400 uppercase font-semibold">
                              Fee
                            </div>
                            <PriceDisplay
                              amount={tc.fee_usd || 60}
                              className="font-medium text-[#0B5C4C] text-lg"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                          <div className="p-3.5 space-y-1 border-t border-slate-200/80">
                            <span className="text-slate-400 block text-sm">
                              Confirmed Date & Time:
                            </span>
                            <strong className="text-slate-900 text-sm">
                              {tc.confirmed_slot
                                ? new Date(tc.confirmed_slot).toLocaleString()
                                : "Pending confirmation"}
                            </strong>
                          </div>

                          {tc.meeting_link && (
                            <div className="p-3.5 flex items-center justify-between border-t border-slate-200/80">
                              <div>
                                <span className="text-[#0B5C4C] block text-sm font-medium">
                                  Encrypted Video Room:
                                </span>
                                <span className="text-sm font-semibold text-slate-800">
                                  Google Meet / Video Link
                                </span>
                              </div>
                              <a
                                href={tc.meeting_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-xl font-medium text-sm flex items-center gap-1.5 "
                              >
                                <Video
                                  strokeWidth={1.35}
                                  className="w-3.5 h-3.5"
                                />
                                <span>Join Video Call</span>
                              </a>
                            </div>
                          )}
                        </div>

                        {tc.doctor_summary_notes && (
                          <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-100 text-sm space-y-1.5">
                            <span className="font-medium text-emerald-900 block text-sm">
                              Surgeon Second Opinion Notes:
                            </span>
                            <p className="text-slate-800 leading-relaxed">
                              {tc.doctor_summary_notes}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white p-12 text-center rounded-xl border border-slate-200/80 text-slate-500 space-y-2">
                  <Video
                    strokeWidth={1.35}
                    className="w-10 h-10 text-gray-300 mx-auto"
                  />
                  <h4 className="font-medium text-base text-slate-800">
                    No Teleconsultations Booked
                  </h4>
                  <p className="text-sm max-w-sm mx-auto">
                    Request a 30-minute direct video consultation with a senior
                    Indian surgeon before traveling.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DOCUMENT VAULT & LIVE AI PRE-ORGANIZER */}
          {activeTab === "documents" && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80  space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-base text-slate-900">
                      Medical documents
                    </h3>
                    <p className="text-sm text-slate-500">
                      Upload reports for hospital review.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowDocModal(true);
                      setDocResult(null);
                      setDocError("");
                      setDocNotice("");
                    }}
                    className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition  cursor-pointer"
                  >
                    <Sparkles strokeWidth={1.35} className="w-4 h-4" />
                    <span>Upload a report</span>
                  </button>
                </div>

                {currentCase.visa_letter_url &&
                  currentCase.visa_invitation_status === "issued" && (
                    <a
                      href={currentCase.visa_letter_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm text-[#0B5C4C]"
                    >
                      View issued hospital invitation
                    </a>
                  )}
                {documents.length === 0 && (
                  <div className="border-y border-slate-200 py-10">
                    <h4 className="text-lg font-medium">
                      No reports uploaded yet
                    </h4>
                    <p className="mt-2 text-sm text-slate-500">
                      Only reports uploaded to this case appear here. Visa
                      letters appear after the hospital issues one.
                    </p>
                  </div>
                )}
                {docNotice && (
                  <p role="status" className="text-sm text-[#0B5C4C]">
                    {docNotice}
                  </p>
                )}
                <p className="text-sm text-slate-500">
                  Reports up to 20 MB. AI organization is optional and does not
                  replace hospital review.
                </p>
                {/* Document Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  {documents
                    .map((d) => ({
                      id: d.id,
                      name: d.file_name,
                      size: "Cloud Vault",
                      category: d.doc_category,
                      storage_path: d.storage_path,
                      signedUrl: d.signedUrl || null,
                      date: d.created_at
                        ? new Date(d.created_at).toLocaleDateString()
                        : "Just now",
                    }))
                    .map((doc, idx) => (
                      <div
                        key={idx}
                        className="p-4 space-y-3 flex flex-col justify-between border-t border-slate-200/80"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#0B5C4C] flex items-center justify-center font-medium flex-shrink-0">
                              <FileText
                                strokeWidth={1.35}
                                className="w-4 h-4"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5
                                className="font-medium text-sm text-slate-900 truncate"
                                title={doc.name}
                              >
                                {doc.name}
                              </h5>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-sm bg-white border px-1.5 py-0.5 rounded text-slate-600 font-medium">
                                  {doc.category?.replaceAll("_", " ")}
                                </span>
                                <span className="text-sm text-slate-400">
                                  {doc.date}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          disabled={downloadingDocId === (doc.id || doc.name)}
                          className="w-full bg-white hover:bg-gray-100 text-slate-800 py-2 rounded-xl border text-center font-semibold text-sm flex items-center justify-center gap-1.5 transition  cursor-pointer"
                        >
                          <Download
                            strokeWidth={1.35}
                            className="w-3.5 h-3.5 text-[#0B5C4C]"
                          />
                          <span>
                            {downloadingDocId === (doc.id || doc.name)
                              ? "Generating Link..."
                              : "Download / Preview"}
                          </span>
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* AI Pre-Organizer Modal */}
              {showDocModal && (
                <EditorialDialog
                  open={true}
                  hideHeader
                  title="Review medical document"
                  onClose={() => setShowDocModal(false)}
                  widthClass="max-w-2xl"
                >
                  <div className="bg-white rounded-xl max-w-2xl w-full p-6 sm:p-8  space-y-5 max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center justify-between border-b pb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles
                          strokeWidth={1.35}
                          className="w-5 h-5 text-[#0B5C4C]"
                        />
                        <div>
                          <h3 className="font-medium text-base text-slate-900">
                            Review medical document
                          </h3>
                          <p className="text-sm text-slate-500">
                            Encrypted upload to Supabase case-vault with
                            automatic clinical data extraction.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowDocModal(false)}
                        className="text-slate-400 p-1 cursor-pointer"
                      >
                        <X strokeWidth={1.35} className="w-5 h-5" />
                      </button>
                    </div>

                    {docResult ? (
                      <div className="space-y-4 text-sm">
                        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-emerald-900 uppercase text-sm">
                              Category: {docResult.document_category}
                            </span>
                            <span className="bg-[#0B5C4C] text-white text-sm font-medium px-2 py-0.5 rounded-full">
                              {docResult.target_specialty}
                            </span>
                          </div>
                          <h4 className="font-medium text-sm text-slate-900">
                            {docResult.extracted_condition}
                          </h4>
                          <p className="text-slate-700 leading-relaxed">
                            {docResult.summary_paragraph}
                          </p>
                        </div>

                        {docResult.clinical_parameters &&
                          docResult.clinical_parameters.length > 0 && (
                            <div className="p-3.5 space-y-2 border-t border-slate-200/80">
                              <span className="font-medium text-slate-800 text-sm block">
                                Key Clinical Findings Extracted:
                              </span>
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                {docResult.clinical_parameters.map(
                                  (p: any, i: number) => (
                                    <div
                                      key={i}
                                      className="bg-white p-2 rounded-lg border border-slate-200/80"
                                    >
                                      <span className="text-slate-500 block text-sm">
                                        {p.metric}
                                      </span>
                                      <strong className="text-slate-900">
                                        {p.value}
                                      </strong>{" "}
                                      ·{" "}
                                      <span className="text-emerald-700">
                                        {p.interpretation}
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>
                            </div>
                          )}

                        <div className="flex justify-end pt-2">
                          <button
                            onClick={() => setShowDocModal(false)}
                            className="bg-[#0B5C4C] text-white px-6 py-2.5 rounded-xl font-medium text-sm  cursor-pointer"
                          >
                            Done & Close
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleAnalyzeDocument}
                        className="space-y-4 text-sm"
                      >
                        {docError && (
                          <p
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                          >
                            {docError}
                          </p>
                        )}
                        {docNotice && (
                          <p role="status" className="text-sm text-[#0B5C4C]">
                            {docNotice}
                          </p>
                        )}
                        <div className="flex p-1 border-t border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setDocUploadMode("file")}
                            className={`flex-1 py-1.5 rounded-lg font-medium text-sm transition cursor-pointer ${
                              docUploadMode === "file"
                                ? "bg-white text-[#0B5C4C] "
                                : "text-slate-600"
                            }`}
                          >
                            Upload a file
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocUploadMode("text")}
                            className={`flex-1 py-1.5 rounded-lg font-medium text-sm transition cursor-pointer ${
                              docUploadMode === "text"
                                ? "bg-white text-[#0B5C4C] "
                                : "text-slate-600"
                            }`}
                          >
                            Paste Clinical Notes / OCR
                          </button>
                        </div>

                        <div>
                          <label className="block font-medium text-slate-700 mb-1">
                            Document Category
                          </label>
                          <select
                            value={docCategory}
                            onChange={(e) => setDocCategory(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                          >
                            <option value="discharge_summary">
                              Discharge Summary / Clinical Notes
                            </option>
                            <option value="imaging_report">
                              Imaging Report (MRI / CT / X-Ray / Angiography)
                            </option>
                            <option value="pathology_lab">
                              Pathology / Blood Lab Results / Biopsy
                            </option>
                            <option value="prescription">
                              Prescription / Medication Schedule
                            </option>
                            <option value="other">Other Medical Record</option>
                          </select>
                        </div>

                        {docUploadMode === "file" ? (
                          <div>
                            <label className="block font-medium text-slate-700 mb-1">
                              Select Document File (PDF, PNG, JPG, TXT)
                            </label>
                            <input
                              type="file"
                              aria-label="Choose a medical report"
                              accept=".pdf,.png,.jpg,.jpeg,.txt"
                              disabled={analyzingDoc}
                              onChange={(e) => {
                                setSelectedFile(e.target.files?.[0] || null);
                                setDocError("");
                              }}
                              className="block w-full"
                            />
                            <p className="mt-2 text-sm text-slate-500">
                              PDF, PNG, JPG or TXT. Maximum 20 MB per report.
                            </p>
                            <label className="mt-4 flex items-center gap-3 text-sm">
                              <input
                                type="checkbox"
                                checked={organizeWithAi}
                                onChange={(event) =>
                                  setOrganizeWithAi(event.target.checked)
                                }
                              />
                              Organize readable report text with AI after saving
                            </label>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Document File Name
                              </label>
                              <input
                                type="text"
                                value={docFileName}
                                onChange={(e) => setDocFileName(e.target.value)}
                                placeholder="e.g. Echo_Report_2026.txt"
                                className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Paste Medical Report / Clinical Notes /
                                Discharge Text
                              </label>
                              <textarea
                                rows={6}
                                required
                                value={docText}
                                onChange={(e) => setDocText(e.target.value)}
                                placeholder="Paste OCR text, laboratory findings, MRI impression, or surgical discharge notes..."
                                className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none font-mono"
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowDocModal(false)}
                            className="px-4 py-2 border rounded-xl text-slate-600 font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={
                              analyzingDoc ||
                              (docUploadMode === "file" && !selectedFile)
                            }
                            className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-1.5  cursor-pointer"
                          >
                            {analyzingDoc
                              ? "Parsing & Organizing..."
                              : "Upload & Pre-Organize"}
                            <Sparkles
                              strokeWidth={1.35}
                              className="w-3.5 h-3.5"
                            />
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </EditorialDialog>
              )}
            </div>
          )}

          {/* TAB 5: TRAVEL & VISA LOGISTICS */}
          {activeTab === "logistics" && (
            <div className="space-y-6">
              {/* Section 1: Official Indian Medical Visa Invitation Letter Download Card */}
              {currentCase.visa_letter_url ? (
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-6 sm:p-7 border border-emerald-300  flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#0B5C4C] text-white text-sm font-medium px-2.5 py-0.5 rounded-full">
                        Official Visa Document
                      </span>
                      <span className="text-sm text-emerald-800 font-semibold">
                        Government of India / FRRO Compliant
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-slate-900">
                      Hospital Medical Visa (e-Med) Invitation Letter
                    </h3>
                    <p className="text-sm text-slate-600 max-w-xl">
                      Download your hospital invitation letter.
                    </p>
                  </div>

                  <a
                    href={currentCase.visa_letter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition  self-start sm:self-auto shrink-0"
                  >
                    <Download strokeWidth={1.35} className="w-4 h-4" />
                    <span>Download Official Visa Letter</span>
                  </a>
                </div>
              ) : (
                <div className="bg-amber-50 rounded-xl p-6 border border-amber-200 text-sm text-amber-900 space-y-1">
                  <div className="font-medium text-sm flex items-center gap-1.5">
                    <Clock
                      strokeWidth={1.35}
                      className="w-4 h-4 text-amber-600"
                    />
                    <span>
                      Hospital Medical Visa Letter Status:{" "}
                      {currentCase.visa_invitation_status?.toUpperCase() ||
                        "NOT REQUESTED"}
                    </span>
                  </div>
                  <p>
                    {currentCase.stage >= "6_booking_confirmed"
                      ? "The hospital IPD desk is drafting your official visa invitation letter. It will appear here for 1-click download as soon as issued."
                      : 'Please confirm a hospital quote in the "Hospital Quotes" tab to instruct the hospital to issue your visa invitation letter.'}
                  </p>
                </div>
              )}

              {/* Section 2: Direct Multi-Provider Flight Search & Recovery Stays Engine */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-base text-slate-900">
                      Direct Flight & Hospital Stay Comparison (Indian OTAs &
                      Skyscanner)
                    </h3>
                    <p className="text-sm text-slate-500">
                      Pre-filled with your case destination (
                      {currentCase.preferred_cities?.[0] || "Delhi"}), dates,
                      and companion count.
                    </p>
                  </div>
                  <Link
                    href="/book-flights"
                    target="_blank"
                    className="text-sm text-[#0B5C4C] hover:underline font-medium flex items-center gap-1"
                  >
                    <span>Full Screen Booking Portal</span>
                    <ExternalLink strokeWidth={1.35} className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <TravelBookingEngine
                  caseId={currentCase.id}
                  initialDestHub={
                    currentCase.preferred_cities?.some((c) =>
                      c.toLowerCase().includes("mumbai"),
                    )
                      ? "BOM"
                      : currentCase.preferred_cities?.some((c) =>
                            c.toLowerCase().includes("chennai"),
                          )
                        ? "MAA"
                        : currentCase.preferred_cities?.some((c) =>
                              c.toLowerCase().includes("bangalore"),
                            )
                          ? "BLR"
                          : currentCase.preferred_cities?.some((c) =>
                                c.toLowerCase().includes("hyderabad"),
                              )
                            ? "HYD"
                            : "DEL"
                  }
                  initialCity={currentCase.preferred_cities?.[0] || "Delhi"}
                  initialHospitalArea={currentCase.hotel_preference || ""}
                  initialDepartureDate={
                    currentCase.arrival_datetime
                      ? new Date(currentCase.arrival_datetime)
                          .toISOString()
                          .slice(0, 10)
                      : undefined
                  }
                  initialPassengers={Math.max(
                    1,
                    (currentCase.companion_count || 0) + 1,
                  )}
                  initialFlightNo={currentCase.arrival_flight_number || ""}
                  onSaved={(details) => {
                    if (details.case) {
                      setCurrentCase((prev) => ({
                        ...prev,
                        ...details.case,
                      }));
                    }
                    if (details.tasks && details.tasks.length > 0) {
                      setTasks((prev) => [...prev, ...details.tasks]);
                    }
                  }}
                />
              </div>

              {/* Section 3: Ground Logistics & Assigned Airport Driver Card */}
              <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80  space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-base text-slate-900">
                      Ground Mobility & Airport Transit ({tasks.length})
                    </h3>
                    <p className="text-sm text-slate-500">
                      Coordinated under DPDP non-medical privacy shield
                    </p>
                  </div>
                  <span className="text-sm bg-emerald-50 text-[#0B5C4C] px-3 py-1 rounded-full font-medium border border-emerald-200">
                    Ground Shield Active
                  </span>
                </div>

                {tasks.length > 0 ? (
                  <div className="space-y-3">
                    {tasks.map((t: any) => (
                      <div
                        key={t.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm border-t border-slate-200/80"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-slate-900 capitalize">
                              {t.task_type.replace("_", " ")}
                            </span>
                            <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2 py-0.5 rounded-full uppercase">
                              {t.status}
                            </span>
                          </div>
                          <p className="text-slate-700 font-medium">
                            {t.pickup_or_venue_details}
                          </p>
                          <p className="text-slate-400 text-sm">
                            Scheduled: {new Date(t.scheduled_at).toUTCString()}{" "}
                            · Language: {t.language_required}
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="text-sm text-slate-500 font-semibold">
                            Concierge Service
                          </div>
                          <div className="text-sm text-emerald-700 font-medium">
                            Complimentary with Assisted Care
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-slate-500 border-t border-slate-200/80">
                    Airport pickup will be dispatched automatically upon
                    confirmation of your arrival flight schedule.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: RECOVERY CHECK-IN SIMULATOR (TRIP-8 & SEC 9.2) */}
          {activeTab === "recovery" && (
            <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80  space-y-5">
              <div>
                <h3 className="font-medium text-base text-slate-900 flex items-center gap-2">
                  <HeartPulse
                    strokeWidth={1.35}
                    className="w-5 h-5 text-rose-600"
                  />
                  <span>
                    Post-Treatment Recovery & Complication Escalation Safety
                    Check
                  </span>
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Log recovery updates for your care team.
                </p>
              </div>

              {recoveryResult && (
                <div
                  className={`p-5 rounded-xl border space-y-2 text-sm ${
                    recoveryResult.is_emergency
                      ? "bg-rose-50 border-rose-300 text-rose-900"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                  }`}
                >
                  <div className="flex items-center justify-between font-medium">
                    <span className="uppercase text-sm flex items-center gap-1.5">
                      {recoveryResult.is_emergency ? (
                        <>
                          <AlertTriangle
                            strokeWidth={1.35}
                            className="w-4 h-4 text-rose-600"
                          />
                          <span>CRITICAL COMPLICATION ALERT TRIGGERED</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2
                            strokeWidth={1.35}
                            className="w-4 h-4 text-emerald-600"
                          />
                          <span>Routine Recovery Progress</span>
                        </>
                      )}
                    </span>
                    <span className="text-sm font-mono">
                      {recoveryResult.severity_level}
                    </span>
                  </div>
                  <p className="font-medium leading-relaxed">
                    {recoveryResult.clinical_rationale}
                  </p>
                  <div className="pt-1">
                    <strong>Patient Directive:</strong>{" "}
                    {recoveryResult.patient_advice}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleRecoveryCheckin}
                className="space-y-4 text-sm"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Days Post-Operation
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={daysPostOp}
                      onChange={(e) => setDaysPostOp(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Procedure
                    </label>
                    <input
                      type="text"
                      disabled
                      value={currentCase.target_specialty}
                      className="w-full bg-gray-100 border border-slate-200/80 rounded-xl px-3 py-2 text-sm text-slate-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Describe Current Symptoms (e.g. Pain level 1-10, fever
                    temperature, wound appearance, mobility)
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={recoveryNotes}
                    onChange={(e) => setRecoveryNotes(e.target.value)}
                    placeholder="e.g. Mild pain around knee incision, taking paracetamol, walked 100 meters with walker. No fever."
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={checkingRecovery}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-1.5  cursor-pointer"
                >
                  {checkingRecovery
                    ? "Evaluating with Safety AI..."
                    : "Submit Daily Recovery Check-in"}
                  <HeartPulse strokeWidth={1.35} className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 7: WRITE REVIEW & AI MODERATION (TRUST-3) */}
          {activeTab === "review" && (
            <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80  space-y-5">
              <div>
                <h3 className="font-medium text-base text-slate-900 flex items-center gap-2">
                  <Star
                    strokeWidth={1.35}
                    className="w-5 h-5 text-amber-500 fill-amber-500"
                  />
                  <span>Submit Verified Post-Treatment Review (TRUST-3)</span>
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Share your care experience.
                </p>
              </div>

              {reviewResult && (
                <div
                  className={`p-4 rounded-xl border text-sm space-y-1.5 ${
                    reviewResult.approved
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  <div className="font-medium text-sm">
                    Moderation Status: {reviewResult.moderation_status} (Score:{" "}
                    {reviewResult.authenticity_score}/100)
                  </div>
                  <p>
                    {reviewResult.approved
                      ? "Your review complies with IMC 2002 ethics and has been published."
                      : "Your review contained superlatives and was queued for editor sanitation."}
                  </p>
                  <div className="pt-1">
                    <strong>Sanitized Version:</strong>{" "}
                    {reviewResult.suggested_clean_text}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitReview} className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Hospital / Specialist
                    </label>
                    <input
                      type="text"
                      value={reviewHospital}
                      onChange={(e) => setReviewHospital(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Rating
                    </label>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                    >
                      <option value={5}>
                        5 Stars - Outstanding Care & Outcomes
                      </option>
                      <option value={4}>4 Stars - Good Medical Care</option>
                      <option value={3}>3 Stars - Average Experience</option>
                      <option value={2}>2 Stars - Suboptimal</option>
                      <option value={1}>1 Star - Poor</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Review Feedback
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Describe your care experience, doctor communication, room cleanliness, and coordinator support..."
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-1.5  cursor-pointer"
                >
                  {submittingReview
                    ? "Screening with Ethics AI..."
                    : "Submit Patient Review"}
                  <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 8: COORDINATOR CHAT */}
          {activeTab === "messages" && (
            <div className="bg-white rounded-xl border border-slate-200/80  overflow-hidden flex flex-col h-[580px]">
              <div className="p-4 bg-[#0B1F3A] text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#0B5C4C] text-white flex items-center justify-center font-medium">
                    <User strokeWidth={1.35} className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm">
                      {currentCase.coordinator?.full_name || "Your care team"}
                    </h4>
                    <p className="text-sm text-slate-400">
                      Encrypted Case Discussion · Case #
                      {currentCase.case_number}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAF9]">
                {messages.map((m) => {
                  const isPatient = m.sender_type === "patient";
                  const isAI = ["ai_assistant", "ai_bot"].includes(
                    m.sender_type,
                  );
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-2.5 ${isPatient ? "flex-row-reverse" : "flex-row"}`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold ${
                          isPatient
                            ? "bg-gray-800 text-white"
                            : isAI
                              ? "bg-[#0B5C4C] text-white"
                              : "bg-blue-600 text-white"
                        }`}
                      >
                        {isPatient ? (
                          <User strokeWidth={1.35} className="w-4 h-4" />
                        ) : isAI ? (
                          <Bot strokeWidth={1.35} className="w-4 h-4" />
                        ) : (
                          <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
                        )}
                      </div>

                      <div
                        className={`max-w-[80%] p-3.5 rounded-xl text-sm leading-relaxed ${
                          isPatient
                            ? "bg-[#0B5C4C] text-white rounded-tr-none"
                            : "bg-white text-slate-800 border border-slate-200/80  rounded-tl-none"
                        }`}
                      >
                        <div className="text-sm font-medium text-slate-400 mb-1 flex items-center justify-between">
                          <span>
                            {isPatient
                              ? "You"
                              : isAI
                                ? "MedBridge AI"
                                : m.sender_type === "doctor"
                                  ? "Hospital care desk"
                                  : m.sender_type === "system"
                                    ? "Case update"
                                    : m.sender_type === "family"
                                      ? "Family companion"
                                      : "Care coordinator"}
                          </span>
                          {m.channel === "whatsapp" && (
                            <span className="bg-[#25D366] text-white text-sm px-1.5 py-0.2 rounded font-medium">
                              WhatsApp
                            </span>
                          )}
                        </div>
                        <div className="whitespace-pre-line">
                          {m.message_text}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-white border-t border-slate-200/80 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Write a message to your care team..."
                  className="flex-1 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  disabled={sendingMessage}
                />
                <button
                  type="submit"
                  disabled={sendingMessage || !newMessage.trim()}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] disabled:opacity-50 text-white p-2.5 rounded-lg transition cursor-pointer"
                >
                  <Send strokeWidth={1.35} className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right 35% (4 Cols): Unified Timeline & Action Checklist */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-sm font-medium text-[#0B1F3A]">
                Action Checklist
              </span>
              <span className="text-sm font-semibold text-[#0B5C4C]">
                Live Sync
              </span>
            </div>
            <div className="space-y-2 text-sm">
              {[
                {
                  label: "Upload diagnostic scans / lab reports",
                  done: documents.length > 0,
                  tab: "documents" as const,
                },
                {
                  label: "Review verified hospital quote(s)",
                  done: quotes.some(
                    (q) => q.status === "sent" || q.status === "accepted",
                  ),
                  tab: "quotes" as const,
                },
                {
                  label: "Submit passport & flight details",
                  done: Boolean(currentCase.arrival_flight_number),
                  tab: "logistics" as const,
                },
                {
                  label: "Hospital e-Medical Visa invitation",
                  done: currentCase.visa_invitation_status === "issued",
                  tab: "logistics" as const,
                },
              ].map((chk, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveTab(chk.tab)}
                  className="w-full flex items-center justify-between p-2 rounded-lg border border-slate-200/60 bg-[#FAFAF9] hover:border-[#0B5C4C] text-left transition cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-[#0B1F3A] font-medium">
                    <CheckCircle2
                      strokeWidth={1.35}
                      className={`w-4 h-4 shrink-0 ${chk.done ? "text-[#0B5C4C]" : "text-slate-300"}`}
                    />
                    <span
                      className={chk.done ? "line-through text-slate-400" : ""}
                    >
                      {chk.label}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-2.5">
            <div className="text-sm font-medium text-[#0B1F3A] border-b border-slate-100 pb-2">
              Unified Activity Timeline ({messages.length})
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-sm">
              {messages
                .slice(-5)
                .reverse()
                .map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 space-y-0.5 border-t border-slate-200/80"
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-[#0B5C4C] uppercase">
                      <span>{m.sender_type.replace("_", " ")}</span>
                      <span className="font-mono text-slate-400 font-normal">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600 line-clamp-2">
                      {m.message_text}
                    </p>
                  </div>
                ))}
              {messages.length === 0 && (
                <p className="text-slate-400 text-center py-3">
                  No timeline updates recorded yet.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Family Co-Decider Modal (AUTH-4) */}
      {showFamilyModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Request companion access"
          busy={familySubmitting}
          onClose={() => setShowFamilyModal(false)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6  space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Users strokeWidth={1.35} className="w-5 h-5 text-[#0B5C4C]" />
                <h3 className="font-medium text-sm text-slate-900">
                  Request companion access
                </h3>
              </div>
              <button
                onClick={() => setShowFamilyModal(false)}
                className="text-slate-400 p-1 cursor-pointer"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            {familyInvited ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2
                  strokeWidth={1.35}
                  className="w-10 h-10 text-[#0B5C4C] mx-auto"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  Request saved
                </h4>
                <p className="text-sm text-slate-600">
                  Your care team has received the access request for{" "}
                  <strong>{familyEmail}</strong>. They will verify consent and
                  identity before arranging access. No invitation email has been
                  sent yet.
                </p>
                <button
                  onClick={() => {
                    setShowFamilyModal(false);
                    setFamilyInvited(false);
                  }}
                  className="mt-2 bg-[#0B5C4C] text-white px-4 py-1.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (familySubmitting) return;
                  setFamilySubmitting(true);
                  setFamilyError("");
                  try {
                    const response = await fetch("/api/cases/messages", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        caseId: currentCase.id,
                        text: `Companion access request: ${familyName.trim()} (${familyRelation}), ${familyEmail.trim()}. Please verify identity and consent before arranging access.`,
                      }),
                    });
                    const result = await response.json();
                    if (!response.ok)
                      throw new Error(
                        result.error || "The request could not be saved.",
                      );
                    setMessages((prev) => [...prev, result.message]);
                    setFamilyInvited(true);
                  } catch (error) {
                    setFamilyError(
                      error instanceof Error
                        ? error.message
                        : "The request could not be saved. Try again.",
                    );
                  } finally {
                    setFamilySubmitting(false);
                  }
                }}
                className="space-y-3 text-sm"
              >
                <p className="text-slate-600">
                  Ask your care team to arrange access for a trusted companion.
                </p>
                {familyError && (
                  <p role="alert" className="text-sm text-red-700">
                    {familyError}
                  </p>
                )}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder="e.g. Tariq Al-Mansoor"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={familyEmail}
                    onChange={(e) => setFamilyEmail(e.target.value)}
                    placeholder="e.g. tariq@gmail.com"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Relationship to Patient
                  </label>
                  <select
                    value={familyRelation}
                    onChange={(e) => setFamilyRelation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  >
                    <option value="Spouse">Spouse</option>
                    <option value="Adult Child">Adult Child</option>
                    <option value="Parent">Parent</option>
                    <option value="Legal Guardian">Legal Guardian</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFamilyModal(false)}
                    className="px-3 py-1.5 border rounded-xl text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={familySubmitting}
                    className="bg-[#0B5C4C] text-white px-4 py-1.5 rounded-xl font-medium  cursor-pointer"
                  >
                    {familySubmitting ? "Saving request…" : "Request access"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </EditorialDialog>
      )}

      {/* Service Checkout & Receipt Modal */}
      <CheckoutModal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        mode="tier_upgrade"
        caseId={currentCase.id}
        targetTier={currentCase.tier === "Concierge" ? "Concierge" : "Assisted"}
      />
    </div>
  );
}
