"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState, useMemo, useEffect } from "react";
import Link from "@/components/workspace-link";
import { Case, CaseStage, QuoteRequest } from "@/types/database";
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Plane,
  AlertTriangle,
  User,
  LayoutGrid,
  List,
  Plus as Sparkles,
  Users,
  CopyCheck,
  X,
  Bot,
  BellRing,
  Truck,
  RefreshCw,
} from "@/components/ui-icons";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

const STAGES: { key: CaseStage; title: string; color: string }[] = [
  {
    key: "1_new_inquiry",
    title: "1. New Inquiry",
    color: "border-blue-400 bg-blue-50/40",
  },
  {
    key: "2_qualification",
    title: "2. Qualification",
    color: "border-indigo-400 bg-indigo-50/40",
  },
  {
    key: "3_options_shared",
    title: "3. Options Shared",
    color: "border-purple-400 bg-purple-50/40",
  },
  {
    key: "4_quote_requested",
    title: "4. Quote Requested",
    color: "border-amber-400 bg-amber-50/40",
  },
  {
    key: "5_quote_sent",
    title: "5. Quote Sent",
    color: "border-emerald-500 bg-emerald-50/40",
  },
  {
    key: "6_booking_confirmed",
    title: "6. Booking Confirmed",
    color: "border-teal-400 bg-teal-50/40",
  },
  {
    key: "7_travel_planning",
    title: "7. Travel Planning",
    color: "border-cyan-400 bg-cyan-50/40",
  },
  {
    key: "8_in_treatment",
    title: "8. In Treatment",
    color: "border-rose-400 bg-rose-50/40",
  },
  {
    key: "9_post_treatment_followup",
    title: "9. Post-Treatment Followup",
    color: "border-orange-400 bg-orange-50/40",
  },
  {
    key: "10_closed",
    title: "10. Closed",
    color: "border-green-500 bg-green-50/40",
  },
];

export function OpsCasesClient({
  initialCases,
  initialQuoteRequests = [],
  initialLogisticsTasks = [],
}: {
  initialCases: Case[];
  initialQuoteRequests?: QuoteRequest[];
  initialLogisticsTasks?: any[];
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [pendingVisaLetters, setPendingVisaLetters] = useState<any[]>([]);
  const [feedback, setFeedback] = useState("");
  const [cases, setCases] = useState<Case[]>(initialCases);
  const [quoteRequests, setQuoteRequests] =
    useState<QuoteRequest[]>(initialQuoteRequests);
  const [logisticsTasks, setLogisticsTasks] = useState<any[]>(
    initialLogisticsTasks,
  );
  const [remindedRfqIds, setRemindedRfqIds] = useState<string[]>([]);
  const [remindingRfqId, setRemindingRfqId] = useState<string | null>(null);
  const [stagingCaseId, setStagingCaseId] = useState<string | null>(null);
  const [rescanningWatchdog, setRescanningWatchdog] = useState(false);
  const [advancingCaseId, setAdvancingCaseId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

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
  const [viewMode, setViewMode] = useState<"kanban" | "table">("table");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUrgency, setSelectedUrgency] = useState("");
  const [selectedTier, setSelectedTier] = useState("");
  const [selectedStage, setSelectedStage] = useState("");

  // Deduplication Modal State
  const [showDedupeModal, setShowDedupeModal] = useState(false);
  const [checkingDedupe, setCheckingDedupe] = useState(false);
  const [checkingCaseId, setCheckingCaseId] = useState<string | null>(null);
  const [dedupeResult, setDedupeResult] = useState<any>(null);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      if (selectedStage && c.stage !== selectedStage) return false;
      if (selectedUrgency && c.urgency_level !== selectedUrgency) return false;
      if (selectedTier && c.tier !== selectedTier) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesNum = c.case_number.toLowerCase().includes(term);
        const matchesCond = c.condition_summary.toLowerCase().includes(term);
        const matchesSpec = c.target_specialty.toLowerCase().includes(term);
        if (
          !matchesNum &&
          !matchesCond &&
          !matchesSpec &&
          !(c.patient as any)?.full_name?.toLowerCase().includes(term)
        )
          return false;
      }
      return true;
    });
  }, [cases, selectedUrgency, selectedTier, selectedStage, searchTerm]);

  // SLA Watchdog: Check if case is stalled >18 hours in early stages
  const isStalledSLA = (c: Case) => {
    if (["1_new_inquiry", "2_qualification"].includes(c.stage)) {
      const createdTime = new Date(c.created_at).getTime();
      const hoursElapsed = (Date.now() - createdTime) / (1000 * 60 * 60);
      return hoursElapsed > 18;
    }
    return false;
  };

  // Proactive Watchdog Insights (Stalled quote requests >18h & Confirmed Bookings missing Airport Pickup)
  const stalledRfqs = useMemo(() => {
    const now = Date.now();
    return quoteRequests.filter((r) => {
      if (r.status !== "pending_hospital") return false;
      const hours = (now - new Date(r.created_at).getTime()) / (1000 * 60 * 60);
      return hours > 18;
    });
  }, [quoteRequests]);

  const missingLogisticsCases = useMemo(() => {
    const pickupCaseIds = new Set(
      logisticsTasks
        .filter((t) => t.task_type === "airport_pickup")
        .map((t) => t.case_id),
    );
    return cases.filter(
      (c) =>
        ["6_booking_confirmed", "7_travel_planning"].includes(c.stage) &&
        !pickupCaseIds.has(c.id),
    );
  }, [cases, logisticsTasks]);

  useEffect(() => {
    void fetch("/api/ai/watchdog")
      .then((r) => r.json())
      .then((d) => setPendingVisaLetters(d.pendingVisaLetters || []))
      .catch(() => {});
  }, [initialCases]);
  const handleRefreshWatchdog = async () => {
    setRescanningWatchdog(true);
    try {
      const res = await fetch("/api/ai/watchdog");
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The case scan failed. Try again.");
      setPendingVisaLetters(data.pendingVisaLetters || []);
      setActionError("");
      if (data.stalledRfqs) {
        // Trigger local sync with latest scanned stalled quote requests
        setQuoteRequests((prev) => {
          const map = new Map(prev.map((r) => [r.id, r]));
          for (const sr of data.stalledRfqs) {
            map.set(sr.id, { ...(map.get(sr.id) || {}), ...sr });
          }
          return Array.from(map.values());
        });
      }
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "The case scan failed. Try again.",
      );
    } finally {
      setRescanningWatchdog(false);
    }
  };

  const handleSendIpdReminder = async (rfq: QuoteRequest) => {
    if (remindingRfqId) return;
    setRemindingRfqId(rfq.id);
    try {
      const res = await fetch("/api/ai/watchdog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_ipd_reminder",
          quoteRequestId: rfq.id,
          caseId: rfq.case_id,
          hospitalId: rfq.hospital_id,
        }),
      });
      if (!res.ok) throw new Error("Reminder failed");
      setRemindedRfqIds((prev) => [...prev, rfq.id]);
    } catch (e: any) {
      setFeedback("Failed to send IPD reminder: " + e.message);
    } finally {
      setRemindingRfqId(null);
    }
  };

  const handleAutoStageLogistics = async (c: Case) => {
    if (stagingCaseId) return;
    setStagingCaseId(c.id);
    try {
      const res = await fetch("/api/ai/watchdog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stage_logistics",
          caseId: c.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auto-stage failed");
      if (data.tasks) {
        setLogisticsTasks((prev) => [...prev, ...data.tasks]);
      }
    } catch (e: any) {
      setFeedback("Failed to stage logistics: " + e.message);
    } finally {
      setStagingCaseId(null);
    }
  };

  const advanceStage = async (caseId: string) => {
    if (advancingCaseId) return;
    const targetCase = cases.find((c) => c.id === caseId);
    if (!targetCase) return;
    const currentIdx = STAGES.findIndex((s) => s.key === targetCase.stage);
    if (currentIdx >= STAGES.length - 1) return;
    const nextStage = STAGES[currentIdx + 1].key;

    setAdvancingCaseId(caseId);
    setActionError("");
    try {
      const res = await fetch("/api/cases/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, nextStage }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The case stage could not be saved.");
      setCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, ...data.case } : c)),
      );
    } catch (e: any) {
      setActionError(
        e.message || "The case stage could not be saved. Try again.",
      );
    } finally {
      setAdvancingCaseId(null);
    }
  };

  const handleRunDedupeScan = async (activeCase: Case) => {
    if (checkingDedupe) return;
    setCheckingCaseId(activeCase.id);
    setCheckingDedupe(true);
    try {
      const res = await fetch("/api/ai/dedupe-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_name: (activeCase?.patient as any)?.full_name || "",
          phone: (activeCase?.patient as any)?.phone || "",
          email: (activeCase?.patient as any)?.email || "",
          condition_summary: activeCase?.condition_summary || "",
          current_case_id: activeCase?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The duplicate scan failed. Try again.");
      setDedupeResult(data);
      setShowDedupeModal(true);
    } catch (e: any) {
      setShowDedupeModal(false);
      setActionError(e.message || "The duplicate scan failed. Try again.");
    } finally {
      setCheckingDedupe(false);
      setCheckingCaseId(null);
    }
  };

  useEffect(() => setCases(initialCases), [initialCases]);
  useEffect(
    () => setQuoteRequests(initialQuoteRequests),
    [initialQuoteRequests],
  );
  useEffect(
    () => setLogisticsTasks(initialLogisticsTasks),
    [initialLogisticsTasks],
  );

  return (
    <div className="space-y-6">
      {feedback && (
        <FeedbackMessage
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </FeedbackMessage>
      )}
      {actionError && (
        <FeedbackMessage
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {actionError}
        </FeedbackMessage>
      )}
      <div className="workspace-stats">
        <div>
          <p><UiCopy value="Active cases"/></p>
          <strong>{cases.filter((c) => c.stage !== "10_closed").length}</strong>
        </div>
        <div>
          <p><UiCopy value="Awaiting hospital reply"/></p>
          <strong>
            {
              quoteRequests.filter((r) => r.status === "pending_hospital")
                .length
            }
          </strong>
        </div>
        <div>
          <p><UiCopy value="Needs follow-up"/></p>
          <strong>{cases.filter(isStalledSLA).length}</strong>
        </div>
        <div>
          <p><UiCopy value="Travel to arrange"/></p>
          <strong>{missingLogisticsCases.length}</strong>
        </div>
      </div>
      <section className="portal-panel rounded-xl border border-slate-200 bg-white group">
        <header className=" flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="text-lg font-medium"><UiCopy value="Needs attention"/></h2>
            <p className="text-sm text-slate-500 mt-1">
              {stalledRfqs.length} <UiCopy value="overdue hospital replies ·"/>{" "}
              {missingLogisticsCases.length} <UiCopy value="bookings need transport"/>
            </p>
          </div>
        </header>
        <div className="border-t border-slate-200 p-5 space-y-5">
          <button
            className="text-sm text-[#0B5C4C]"
            disabled={rescanningWatchdog}
            onClick={handleRefreshWatchdog}
          >
            {rescanningWatchdog ? uiLabel("Refreshing…") : uiLabel("Refresh tasks")}
          </button>
          {stalledRfqs.length === 0 && missingLogisticsCases.length === 0 && (
            <p className="text-slate-500">
              <UiCopy value="No overdue replies or missing transport arrangements."/>
            </p>
          )}
          {stalledRfqs.map((r) => (
            <div
              key={r.id}
              className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-100 pb-4"
            >
              <div>
                <p className="font-medium">
                  {(r.hospital as any)?.name || "Hospital response"}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {(r.case as any)?.case_number} <UiCopy value="· Awaiting reply for"/>{" "}
                  {Math.round(
                    (Date.now() - new Date(r.created_at).getTime()) / 3600000,
                  )}{" "}
                  <UiCopy value="hours"/>
                </p>
              </div>
              <button
                className="editorial-button self-start"
                disabled={!!remindingRfqId || remindedRfqIds.includes(r.id)}
                onClick={() => handleSendIpdReminder(r)}
              >
                {remindedRfqIds.includes(r.id)
                  ? uiLabel("Reminder sent")
                  : remindingRfqId === r.id
                    ? "Sending…"
                    : "Send reminder"}
              </button>
            </div>
          ))}
          {pendingVisaLetters.map((v) => (
            <div
              key={v.id}
              className="flex justify-between gap-4 border-b border-slate-100 pb-4"
            >
              <p className="text-sm text-slate-600">
                <UiCopy value="Hospital visa letter awaiting a reply for"/>{" "}
                {Math.round((Date.now() - Date.parse(v.created_at)) / 3600000)}{" "}
                <UiCopy value="hours"/>
              </p>
              <Link
                href={`/ops/cases/${v.case_id}`}
                className="text-sm text-[#0B5C4C]"
              >
                <UiCopy value="Open case"/> <ActionArrow />
              </Link>
            </div>
          ))}
          {missingLogisticsCases.map((c) => (
            <div
              key={c.id}
              className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-100 pb-4"
            >
              <div>
                <Link
                  href={`/ops/cases/${c.id}`}
                  className="font-medium text-[#0B5C4C]"
                >
                  {c.case_number}
                </Link>
                <p className="text-sm text-slate-500 mt-1">
                  {(c.patient as any)?.full_name || "Patient"} ·{" "}
                  {c.preferred_cities?.join(", ") || "Destination not provided"}
                </p>
              </div>
              <button
                className="editorial-button self-start"
                disabled={!!stagingCaseId}
                onClick={() => handleAutoStageLogistics(c)}
              >
                {stagingCaseId === c.id ? uiLabel("Arranging…") : uiLabel("Arrange transport")}
              </button>
            </div>
          ))}
        </div>
      </section>
      <section aria-label={uiLabel("Case queue")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-medium">
            <UiCopy value="Case queue"/>{" "}
            <span className="text-slate-400 ml-2 text-base">
              {filteredCases.length}
            </span>
          </h2>
          <div className="inline-flex rounded-full border border-slate-200 p-1">
            <button
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`px-4 py-1.5 rounded-full text-sm ${viewMode === "table" ? "bg-[#e8f1ec] text-[#0B5C4C]" : "text-slate-500"}`}
            >
              <UiCopy value="List"/>
            </button>
            <button
              aria-pressed={viewMode === "kanban"}
              onClick={() => setViewMode("kanban")}
              className={`px-4 py-1.5 rounded-full text-sm ${viewMode === "kanban" ? "bg-[#e8f1ec] text-[#0B5C4C]" : "text-slate-500"}`}
            >
              <UiCopy value="By stage"/>
            </button>
          </div>
        </div>
        <div className="workspace-toolbar">
          <input
            aria-label={uiLabel("Search cases")}
            className="editorial-field flex-1 min-w-[200px]"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={uiLabel("Search patient, case number or specialty")}
          />
          <select
            aria-label={uiLabel("Filter by stage")}
            className="editorial-field !w-auto"
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
          >
            <option value="">All stages</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.title.replace(/^\d+\. /, "")}
              </option>
            ))}
          </select>
          <select
            aria-label={uiLabel("Filter by priority")}
            className="editorial-field !w-auto"
            value={selectedUrgency}
            onChange={(e) => setSelectedUrgency(e.target.value)}
          >
            <option value="">All priorities</option>
            <option value="routine">Standard</option>
            <option value="urgent">Urgent</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        {filteredCases.length === 0 ? (
          <div className="workspace-empty"><UiCopy value="No cases match these filters."/></div>
        ) : viewMode === "table" ? (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="hidden md:grid grid-cols-[1.1fr_1.5fr_1.2fr_.8fr] gap-5 px-5 py-3 bg-[#f7f9f8] text-sm text-slate-500">
              <span>Patient & case</span>
              <span><UiCopy value="Care request"/></span>
              <span><UiCopy value="Stage"/></span>
              <span><UiCopy value="Next step"/></span>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredCases.map((c) => (
                <article
                  key={c.id}
                  className="grid grid-cols-1 md:grid-cols-[1.1fr_1.5fr_1.2fr_.8fr] gap-4 md:gap-5 p-5 items-center hover:bg-[#fafcfb]"
                >
                  <div className="min-w-0">
                    <p className="font-medium break-words">
                      {(c.patient as any)?.full_name || "Patient"}
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      {c.case_number}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {c.target_specialty || "Specialty not provided"}
                    </p>
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                      {c.condition_summary}
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-[#0B5C4C]">
                      {STAGES.find((s) => s.key === c.stage)?.title.replace(
                        /^\d+\. /,
                        "",
                      )}
                    </span>
                    {isStalledSLA(c) && (
                      <p className="text-xs text-amber-800 mt-1">
                        <UiCopy value="Follow-up due · over 18h"/>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href={`/ops/cases/${c.id}`}
                      className="text-sm font-medium text-[#0B5C4C] underline underline-offset-4"
                    >
                      <UiCopy value="Review case"/>
                    </Link>
                    <button
                      className="text-xs text-slate-500"
                      onClick={() => handleRunDedupeScan(c)}
                      disabled={checkingDedupe}
                    >
                      {checkingCaseId === c.id
                        ? uiLabel("Checking…")
                        : uiLabel("Check duplicate")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
            {STAGES.filter((stage) =>
              filteredCases.some((c) => c.stage === stage.key),
            ).map((stage) => (
              <section
                key={stage.key}
                className="portal-panel rounded-xl border border-slate-200 p-5 bg-[#f8faf9]"
              >
                <h3 className="mb-4 flex justify-between">
                  {stage.title.replace(/^\d+\. /, "")}
                  <span className="text-slate-400">
                    {filteredCases.filter((c) => c.stage === stage.key).length}
                  </span>
                </h3>
                <div className="space-y-3">
                  {filteredCases
                    .filter((c) => c.stage === stage.key)
                    .map((c) => (
                      <Link
                        key={c.id}
                        href={`/ops/cases/${c.id}`}
                        className="block border border-slate-200 rounded-lg bg-white p-4"
                      >
                        <p className="font-medium">
                          {(c.patient as any)?.full_name || c.case_number}
                        </p>
                        <p className="text-sm text-slate-500 mt-1">
                          {c.case_number} · {c.target_specialty}
                        </p>
                      </Link>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Duplicate Inquiry Modal */}
      {showDedupeModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Review possible duplicate"
          onClose={() => setShowDedupeModal(false)}
          widthClass="max-w-lg"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6  space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <CopyCheck
                  strokeWidth={1.35}
                  className="w-5 h-5 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-base text-slate-900">
                  <UiCopy value="Review possible duplicate"/>
                </h3>
              </div>
              <button
                onClick={() => setShowDedupeModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            {dedupeResult ? (
              <div className="space-y-3 text-sm">
                <div
                  className={`p-4 rounded-xl border space-y-1.5 ${
                    dedupeResult.is_duplicate
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                  }`}
                >
                  <div className="font-medium text-sm">
                    {dedupeResult.is_duplicate
                      ? "⚠️ Duplicate Inquiries Detected"
                      : "✅ No Duplicate Found"}
                  </div>
                  <p>
                    {dedupeResult.match_rationale ||
                      dedupeResult.recommendation}
                  </p>
                  <div className="text-sm pt-1 font-mono">
                    <UiCopy value="Match Confidence:"/> {dedupeResult.confidence_score}<UiCopy value="% · Action:"/>{" "}
                    {dedupeResult.recommended_action}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setShowDedupeModal(false)}
                    className="bg-[#0B5C4C] text-white px-4 py-2 rounded-xl font-medium"
                  >
                    <UiCopy value="Done"/>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
