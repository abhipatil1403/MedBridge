"use client";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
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
  Sparkles,
  Users,
  CopyCheck,
  X,
  Bot,
  BellRing,
  Truck,
  RefreshCw,
} from "lucide-react";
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
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUrgency, setSelectedUrgency] = useState("");
  const [selectedTier, setSelectedTier] = useState("");

  // Deduplication Modal State
  const [showDedupeModal, setShowDedupeModal] = useState(false);
  const [checkingDedupe, setCheckingDedupe] = useState(false);
  const [dedupeResult, setDedupeResult] = useState<any>(null);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      if (selectedUrgency && c.urgency_level !== selectedUrgency) return false;
      if (selectedTier && c.tier !== selectedTier) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesNum = c.case_number.toLowerCase().includes(term);
        const matchesCond = c.condition_summary.toLowerCase().includes(term);
        const matchesSpec = c.target_specialty.toLowerCase().includes(term);
        if (!matchesNum && !matchesCond && !matchesSpec) return false;
      }
      return true;
    });
  }, [cases, selectedUrgency, selectedTier, searchTerm]);

  // SLA Watchdog: Check if case is stalled >24 hours in early stages
  const isStalledSLA = (c: Case) => {
    if (["1_new_inquiry", "2_qualification"].includes(c.stage)) {
      const createdTime = new Date(c.created_at).getTime();
      const hoursElapsed = (Date.now() - createdTime) / (1000 * 60 * 60);
      return hoursElapsed > 24;
    }
    return false;
  };

  // Proactive Watchdog Insights (Stalled RFQs >24h & Confirmed Bookings missing Airport Pickup)
  const stalledRfqs = useMemo(() => {
    const now = Date.now();
    return quoteRequests.filter((r) => {
      if (r.status !== "pending_hospital") return false;
      const hours = (now - new Date(r.created_at).getTime()) / (1000 * 60 * 60);
      return hours > 24;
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

  const handleRefreshWatchdog = async () => {
    setRescanningWatchdog(true);
    try {
      const res = await fetch("/api/ai/watchdog");
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The case scan failed. Try again.");
      setActionError("");
      if (data.stalledRfqs) {
        // Trigger local sync with latest scanned stalled RFQs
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

  const handleRunDedupeScan = async () => {
    setCheckingDedupe(true);
    setShowDedupeModal(true);
    try {
      const activeCase = cases[0];
      const res = await fetch("/api/ai/dedupe-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_name:
            (activeCase?.patient as any)?.full_name || "Amara Al-Mansoor",
          phone: (activeCase?.patient as any)?.phone || "+971-50-1234567",
          email: (activeCase?.patient as any)?.email || "patient@gmail.com",
          condition_summary:
            activeCase?.condition_summary || "Heart valve and bypass surgery",
          current_case_id: activeCase?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The duplicate scan failed. Try again.");
      setDedupeResult(data);
    } catch (e: any) {
      setShowDedupeModal(false);
      setActionError(e.message || "The duplicate scan failed. Try again.");
    } finally {
      setCheckingDedupe(false);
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
        <p
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </p>
      )}
      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {actionError}
        </p>
      )}
      {/* AGENT WATCHDOG INSIGHTS PANEL (Proactive SLA & Concierge Watchdog) */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 text-slate-900  space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0B5C4C] flex items-center justify-center shrink-0">
              <Bot strokeWidth={1.35} className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-medium">
                  Agent Watchdog Insights
                </h3>
                <span className="bg-emerald-500/20 text-emerald-700 border border-emerald-400/30 text-sm font-medium px-2 py-0.5 rounded-full">
                  Live SLA Scanner
                </span>
              </div>
              <p className="text-base text-slate-500">
                Track delayed hospital responses and bookings that need ground
                arrangements.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshWatchdog}
            disabled={rescanningWatchdog}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition shrink-0 cursor-pointer"
          >
            <RefreshCw
              strokeWidth={1.35}
              className={`w-3.5 h-3.5 ${rescanningWatchdog ? "animate-spin" : ""}`}
            />
            <span>
              {rescanningWatchdog ? "Scanning..." : "Re-Scan Live Pipeline"}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
          {/* Card 1: Stalled RFQs (>24h without hospital reply) */}
          <div className="bg-[#FAFAF9] border border-slate-200/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-amber-300">
                <BellRing strokeWidth={1.35} className="w-4 h-4" />
                <span>Stalled RFQs (&gt;24h No Hospital Reply)</span>
              </div>
              <span className="bg-amber-400/20 text-amber-200 px-2 py-0.5 rounded-full text-sm font-medium">
                {stalledRfqs.length} Flagged
              </span>
            </div>

            {stalledRfqs.length > 0 ? (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {stalledRfqs.map((rfq) => {
                  const hours = Math.round(
                    (Date.now() - new Date(rfq.created_at).getTime()) /
                      (1000 * 60 * 60),
                  );
                  const isReminded = remindedRfqIds.includes(rfq.id);
                  return (
                    <div
                      key={rfq.id}
                      className="bg-white/10 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">
                          {(rfq.hospital as any)?.name || "Partner Hospital"} ·{" "}
                          <span className="font-mono text-emerald-700">
                            {(rfq.case as any)?.case_number}
                          </span>
                        </div>
                        <div className="text-sm text-slate-500">
                          Waiting {hours}h ·{" "}
                          {(rfq.case as any)?.target_specialty ||
                            "Specialty Evaluation"}
                        </div>
                      </div>

                      {isReminded ? (
                        <span className="bg-emerald-500/20 text-emerald-700 border border-emerald-400/30 px-3 py-1.5 rounded-xl text-sm font-medium shrink-0">
                          ✓ IPD Reminder Sent
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSendIpdReminder(rfq)}
                          disabled={remindingRfqId === rfq.id}
                          className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3 py-1.5 rounded-xl text-sm font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                        >
                          <BellRing strokeWidth={1.35} className="w-3 h-3" />
                          <span>
                            {remindingRfqId === rfq.id
                              ? "Sending..."
                              : "Send Automated IPD Reminder"}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-sm text-emerald-700 bg-emerald-500/10 border border-emerald-400/20 rounded-xl p-3">
                ✅ All pending hospital RFQs are currently within the 24-hour
                SLA response window.
              </div>
            )}
          </div>

          {/* Card 2: Confirmed Bookings without Ground Pickup */}
          <div className="bg-[#FAFAF9] border border-slate-200/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-cyan-300">
                <Truck strokeWidth={1.35} className="w-4 h-4" />
                <span>Confirmed Bookings Missing Ground Pickup</span>
              </div>
              <span className="bg-cyan-400/20 text-cyan-200 px-2 py-0.5 rounded-full text-sm font-medium">
                {missingLogisticsCases.length} Unstaged
              </span>
            </div>

            {missingLogisticsCases.length > 0 ? (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {missingLogisticsCases.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white/10 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">
                        <span className="font-mono text-emerald-700">
                          {c.case_number}
                        </span>{" "}
                        ·{" "}
                        {(c.patient as any)?.full_name ||
                          "International Patient"}
                      </div>
                      <div className="text-sm text-slate-500">
                        {c.preferred_cities?.[0] || "Delhi"} · Language:{" "}
                        {c.preferred_language || "English"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAutoStageLogistics(c)}
                      disabled={stagingCaseId === c.id}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-xl text-sm font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                    >
                      <Truck strokeWidth={1.35} className="w-3 h-3" />
                      <span>
                        {stagingCaseId === c.id
                          ? "Staging Tasks..."
                          : "Auto-Stage Airport Pickup & Interpreter Tasks"}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-emerald-700 bg-emerald-500/10 border border-emerald-400/20 rounded-xl p-3">
                ✅ Every confirmed booking has airport pickup & medical
                interpreter tasks staged.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SLA Alert Counter Banner */}
      {cases.some(isStalledSLA) && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-sm text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle
              strokeWidth={1.35}
              className="w-5 h-5 text-amber-600 flex-shrink-0"
            />
            <span>
              <strong>24-Hour SLA Watchdog Alert:</strong> One or more inquiries
              have exceeded our 24h qualification SLA window. Please review and
              dispatch preliminary clinical opinions immediately.
            </span>
          </div>
          <button
            type="button"
            onClick={handleRunDedupeScan}
            className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5 flex-shrink-0 transition"
          >
            <CopyCheck strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span>Check Duplicate Inquiries</span>
          </button>
        </div>
      )}

      {/* Control bar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search
            strokeWidth={1.35}
            className="w-4 h-4 text-slate-400 absolute left-3 top-3"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search case #, patient, condition..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-sm sm:text-sm focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handleRunDedupeScan}
            className="bg-[#FAFAF9] border border-[#0B5C4C]/30 text-[#0B5C4C] hover:bg-[#e0f7f3] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
          >
            <CopyCheck strokeWidth={1.35} className="w-4 h-4" />
            <span>Run Duplicate Inquiry Check</span>
          </button>

          {/* Urgency */}
          <select
            value={selectedUrgency}
            onChange={(e) => setSelectedUrgency(e.target.value)}
            className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none"
          >
            <option value="">All Urgency Levels</option>
            <option value="routine">Standard queue</option>
            <option value="urgent">Urgent</option>
            <option value="critical">Critical Emergency</option>
          </select>

          {/* Tier */}
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none"
          >
            <option value="">All Care Tiers</option>
            <option value="Free">Free / Self-Serve</option>
            <option value="Assisted">Assisted Care</option>
            <option value="Concierge">VIP Concierge</option>
          </select>

          {/* View toggle */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "kanban"
                  ? "bg-white  text-[#0B5C4C]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Kanban Board"
            >
              <LayoutGrid strokeWidth={1.35} className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "table"
                  ? "bg-white  text-[#0B5C4C]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Table View"
            >
              <List strokeWidth={1.35} className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === "kanban" ? (
        <div className="overflow-x-auto pb-6 pt-1">
          <div className="flex gap-4 min-w-max">
            {STAGES.map((col) => {
              const colCases = filteredCases.filter((c) => c.stage === col.key);
              return (
                <div
                  key={col.key}
                  className="w-72 flex-shrink-0 bg-white rounded-xl p-4 border border-slate-200/80 flex flex-col space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                    <span className="font-medium text-sm text-slate-900">
                      {col.title}
                    </span>
                    <span className="bg-gray-100 text-slate-700 text-sm font-medium px-2 py-0.5 rounded-full">
                      {colCases.length}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[680px]">
                    {colCases.map((c) => {
                      const stalled = isStalledSLA(c);
                      return (
                        <div
                          key={c.id}
                          className={`bg-slate-50 rounded-xl p-4 border space-y-3 hover: transition ${
                            c.emergency_flagged
                              ? "border-rose-400 bg-rose-50/30"
                              : stalled
                                ? "border-amber-400 bg-amber-50/30 ring-1 ring-amber-300"
                                : "border-slate-200/80"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-sm font-medium text-slate-900">
                              {c.case_number}
                            </span>
                            <span
                              className={`text-sm font-medium px-2 py-0.5 rounded-full uppercase ${
                                c.urgency_level === "urgent"
                                  ? "bg-amber-100 text-amber-800"
                                  : c.urgency_level === "critical"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {c.urgency_level === "routine"
                                ? "Standard queue"
                                : c.urgency_level}
                            </span>
                          </div>

                          {/* Stalled SLA Badge */}
                          {stalled && (
                            <div className="bg-amber-100 text-amber-900 text-sm font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Clock
                                strokeWidth={1.35}
                                className="w-3 h-3 text-amber-600"
                              />
                              <span>&gt;24h SLA Breached</span>
                            </div>
                          )}

                          <div className="text-sm font-semibold text-[#0B5C4C]">
                            {c.target_specialty}
                          </div>

                          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                            {c.condition_summary}
                          </p>

                          <div className="text-sm text-slate-500 flex items-center justify-between pt-1 border-t border-slate-200/80">
                            <span>Target:</span>
                            {c.budget_min_usd != null ? (
                              <PriceDisplay
                                amount={c.budget_min_usd}
                                maxAmount={c.budget_max_usd ?? undefined}
                                className="font-medium text-slate-800 text-sm"
                              />
                            ) : (
                              <span>Not provided</span>
                            )}
                          </div>

                          <div className="pt-2 flex items-center justify-between gap-2">
                            <Link
                              href={`/ops/cases/${c.id}`}
                              className="text-sm bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1"
                            >
                              <span>Workspace</span>
                              <ArrowRight
                                strokeWidth={1.35}
                                className="w-3 h-3"
                              />
                            </Link>

                            <button
                              type="button"
                              onClick={() => advanceStage(c.id)}
                              disabled={advancingCaseId !== null}
                              className="text-sm bg-white border border-slate-200/80 hover:bg-gray-100 text-slate-700 px-2 py-1.5 rounded-xl font-medium"
                              title="Advance to Next Stage"
                            >
                              {advancingCaseId === c.id
                                ? "Saving…"
                                : "Advance →"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Dense Table View */
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-medium uppercase text-sm">
              <tr>
                <th className="p-4">Case #</th>
                <th className="p-4">Stage</th>
                <th className="p-4">Specialty & Condition</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Budget</th>
                <th className="p-4">SLA Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filteredCases.map((c) => {
                const stalled = isStalledSLA(c);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition">
                    <td className="p-4 font-mono font-medium text-slate-900">
                      {c.case_number}
                    </td>
                    <td className="p-4">
                      <span className="bg-[#FAFAF9] text-[#0B5C4C] font-medium px-2.5 py-1 rounded-full text-sm border border-[#0B5C4C]/20">
                        {c.stage.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-4 max-w-xs">
                      <div className="font-medium text-slate-900">
                        {c.target_specialty}
                      </div>
                      <p className="text-slate-500 text-sm truncate">
                        {c.condition_summary}
                      </p>
                    </td>
                    <td className="p-4 text-slate-700 font-medium">
                      {c.preferred_cities?.join(", ") || "Delhi NCR"}
                    </td>
                    <td className="p-4">
                      {c.budget_min_usd != null ? (
                        <PriceDisplay
                          amount={c.budget_min_usd}
                          maxAmount={c.budget_max_usd ?? undefined}
                          className="font-medium text-slate-800"
                        />
                      ) : (
                        <span>Not provided</span>
                      )}
                    </td>
                    <td className="p-4">
                      {stalled ? (
                        <span className="bg-amber-100 text-amber-900 text-sm font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <AlertTriangle
                            strokeWidth={1.35}
                            className="w-3 h-3 text-amber-600"
                          />
                          <span>&gt;24h Stalled</span>
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold text-sm">
                          Normal SLA
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/ops/cases/${c.id}`}
                        className="bg-[#0B5C4C] text-white px-3 py-1.5 rounded-xl font-medium text-sm inline-flex items-center gap-1"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight strokeWidth={1.35} className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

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
                  Review possible duplicate
                </h3>
              </div>
              <button
                onClick={() => setShowDedupeModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-5 h-5" />
              </button>
            </div>

            {checkingDedupe ? (
              <div className="py-8 text-center space-y-2">
                <Sparkles
                  strokeWidth={1.35}
                  className="w-8 h-8 text-[#0B5C4C] animate-spin mx-auto"
                />
                <p className="text-sm text-slate-600">
                  Cross-referencing phone numbers, emails, and clinical intake
                  notes...
                </p>
              </div>
            ) : dedupeResult ? (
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
                    Match Confidence: {dedupeResult.confidence_score}% · Action:{" "}
                    {dedupeResult.recommended_action}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setShowDedupeModal(false)}
                    className="bg-[#0B5C4C] text-white px-4 py-2 rounded-xl font-medium"
                  >
                    Done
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
