"use client";

import { useState, useEffect } from "react";
import { ComplianceReview } from "@/types/database";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  CopyCheck,
} from "lucide-react";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function ComplianceClient({
  initialReviews,
  initialAuditLogs,
  initialOutcomeStats = [],
}: {
  initialReviews: ComplianceReview[];
  initialAuditLogs: any[];
  initialOutcomeStats?: any[];
}) {
  const [feedback, setFeedback] = useState("");
  const [activeTab, setActiveTab] = useState<
    "superlatives" | "outcomes" | "dedupe"
  >("superlatives");
  const [reviews, setReviews] = useState<ComplianceReview[]>(initialReviews);
  useRealtimeSync([
    "compliance_reviews",
    "compliance_queue",
    "doctors",
    "hospitals",
    "partner_applications",
    "outcome_statistics",
  ]);
  const [, setAuditLogs] = useState<any[]>(initialAuditLogs);
  const [outcomeStats, setOutcomeStats] = useState<any[]>(initialOutcomeStats);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const [scanningDedupe, setScanningDedupe] = useState(false);
  const [dedupeResults, setDedupeResults] = useState<any>(null);

  const handleAction = async (
    reviewId: string,
    action: "approved" | "reworded" | "rejected",
    flaggedText: string,
  ) => {
    setProcessingId(reviewId);
    try {
      let resolutionNote = `Compliance officer resolved status to ${action}`;
      let sanitizedText: string | null = null;

      if (action === "reworded") {
        const scanRes = await fetch("/api/ai/compliance-scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: flaggedText }),
        });
        const scanData = await scanRes.json();
        if (!scanRes.ok)
          throw new Error(
            scanData.error || "The wording review failed. Please try again.",
          );
        sanitizedText = scanData.analysis?.reworded_compliant_text;
        if (!sanitizedText?.trim())
          throw new Error(
            "The wording review returned no usable text. Review the original manually.",
          );
        resolutionNote = `AI sanitized text: "${sanitizedText}"`;
      }

      const res = await fetch("/api/compliance/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewId,
          action,
          resolutionNotes: resolutionNote,
          sanitizedText,
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to persist compliance action");
      }

      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                status: action,
                resolution_notes: resolutionNote,
                resolved_at: new Date().toISOString(),
              }
            : r,
        ),
      );
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          action: `COMPLIANCE_${action.toUpperCase()}`,
          entity_type: "compliance_review",
          entity_id: reviewId,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (e: any) {
      setFeedback("Error updating compliance review: " + e.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatApproval = async (statId: string) => {
    if (processingId) return;
    const targetStat = outcomeStats.find((s) => s.id === statId);
    if (!targetStat) return;
    const nextApproved = !targetStat.is_approved;
    setProcessingId(statId);
    setActionError("");
    try {
      const response = await fetch("/api/compliance/outcome-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statId, isApproved: nextApproved }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The approval could not be saved.");
      setOutcomeStats((prev) =>
        prev.map((s) => (s.id === statId ? result.stat : s)),
      );
    } catch (e: any) {
      setActionError(
        e.message || "The approval could not be saved. Try again.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleRunDedupeScan = async (type: "hospital" | "doctor") => {
    setScanningDedupe(true);
    try {
      const res = await fetch("/api/ai/dedupe-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: type }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "The duplicate scan failed. Try again.");
      setDedupeResults(data);
    } catch (e: any) {
      setFeedback("Error running deduplication scan: " + e.message);
    } finally {
      setScanningDedupe(false);
    }
  };

  const pendingReviews = reviews.filter((r) => r.status === "pending");
  const resolvedReviews = reviews.filter((r) => r.status !== "pending");

  useEffect(() => setReviews(initialReviews), [initialReviews]);
  useEffect(() => setAuditLogs(initialAuditLogs), [initialAuditLogs]);
  useEffect(() => setOutcomeStats(initialOutcomeStats), [initialOutcomeStats]);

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
      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {actionError}
        </p>
      )}
      <div className="flex items-center gap-1.5 border-b border-slate-200/80 overflow-x-auto text-sm font-semibold">
        {[
          {
            key: "superlatives",
            label: `Redline Diff Queue (${pendingReviews.length})`,
            icon: ShieldCheck,
          },
          {
            key: "outcomes",
            label: `Outcome Statistics (${outcomeStats.length})`,
            icon: TrendingUp,
          },
          { key: "dedupe", label: "Catalog Deduplication", icon: CopyCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-3.5 py-2.5 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                active
                  ? "border-[#0B5C4C] text-[#0B5C4C] bg-white rounded-t-lg font-medium"
                  : "border-transparent text-slate-500 hover:text-[#0B1F3A]"
              }`}
            >
              <Icon strokeWidth={1.35} className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Side-by-Side Redline Diff Panel */}
      {activeTab === "superlatives" && (
        <div className="space-y-4">
          {pendingReviews.length > 0 ? (
            pendingReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-200/80 bg-white overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-[#FAFAF9] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] px-2 py-0.5 text-sm font-medium uppercase">
                      {rev.review_reason}
                    </span>
                    <span className="font-semibold text-[#0B1F3A] capitalize">
                      {rev.entity_type} #{rev.entity_id?.slice(0, 8)}
                    </span>
                  </div>
                  <span className="text-sm font-mono text-slate-400">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>

                {/* Side-by-Side Redline Diff */}
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 text-sm">
                  <div className="p-4 bg-rose-50/30 space-y-1.5">
                    <div className="text-sm font-medium uppercase tracking-wider text-rose-700 flex items-center gap-1">
                      <AlertTriangle
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5"
                      />
                      <span>Original Profile Text (Redline)</span>
                    </div>
                    <div className="rounded-lg border border-rose-200/80 bg-white p-3 font-mono text-sm text-rose-900 line-through decoration-rose-400">
                      {rev.flagged_text}
                    </div>
                  </div>

                  <div className="p-4 bg-[#0B5C4C]/[0.03] space-y-1.5">
                    <div className="text-sm font-medium uppercase tracking-wider text-[#0B5C4C] flex items-center gap-1">
                      <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span>NMC Clause 6.1 Compliant Rewrite</span>
                    </div>
                    <div className="rounded-lg border border-[#0B5C4C]/25 bg-white p-3 text-sm text-[#0B1F3A]">
                      {rev.resolution_notes ||
                        rev.reviewer_notes ||
                        "Senior specialist with verified clinical accreditations and peer-reviewed procedural experience."}
                    </div>
                  </div>
                </div>

                {/* Instant Approve / Mark Disputed / Block Controls */}
                <div className="px-4 py-2.5 bg-[#FAFAF9] border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-sm text-slate-500">
                    NMC Ethics Code Clause 6.1 &amp; 6.2
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={processingId === rev.id}
                      onClick={() =>
                        handleAction(rev.id, "approved", rev.flagged_text)
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5"
                      />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingId === rev.id}
                      onClick={() =>
                        handleAction(rev.id, "reworded", rev.flagged_text)
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#D99B26]/40 bg-[#D99B26]/10 text-[#9A6B11] hover:bg-[#D99B26]/20 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span>
                        {processingId === rev.id
                          ? "Processing..."
                          : "Mark Disputed"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={processingId === rev.id}
                      onClick={() =>
                        handleAction(rev.id, "rejected", rev.flagged_text)
                      }
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span>Block</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
              All profiles comply with NMC Clause 6.1 regulations.
            </div>
          )}

          {resolvedReviews.length > 0 && (
            <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
              <div className="px-4 py-2.5 bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium text-[#0B1F3A]">
                Resolved Audit History ({resolvedReviews.length})
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                {resolvedReviews.slice(0, 6).map((r) => (
                  <div
                    key={r.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-4"
                  >
                    <span className="text-slate-700 truncate max-w-xl">
                      {r.flagged_text}
                    </span>
                    <span className="rounded-md bg-[#0B5C4C]/10 text-[#0B5C4C] px-2 py-0.5 text-sm font-medium uppercase shrink-0">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Outcome Statistics */}
      {activeTab === "outcomes" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-x-auto text-sm">
          <table className="w-full text-left">
            <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase text-slate-500">
              <tr>
                <th className="p-3.5">Provider</th>
                <th className="p-3.5">Metric</th>
                <th className="p-3.5">Value</th>
                <th className="p-3.5">Source</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {outcomeStats.map((stat) => (
                <tr key={stat.id} className="hover:bg-[#FAFAF9]">
                  <td className="p-3.5 font-semibold text-[#0B1F3A]">
                    {stat.hospital?.name ||
                      stat.doctor?.full_name ||
                      "Accredited Center"}
                  </td>
                  <td className="p-3.5 text-slate-600">{stat.metric_label}</td>
                  <td className="p-3.5 font-mono font-medium text-[#0B5C4C]">
                    {stat.reported_value}
                  </td>
                  <td className="p-3.5 text-slate-500">
                    {stat.tier} · {stat.source_name}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-sm font-medium ${
                        stat.is_approved
                          ? "bg-[#0B5C4C]/10 text-[#0B5C4C]"
                          : "bg-[#D99B26]/15 text-[#9A6B11]"
                      }`}
                    >
                      {stat.is_approved ? "Approved" : "Pending"}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleStatApproval(stat.id)}
                      disabled={processingId !== null}
                      className="px-2.5 py-1 rounded-lg border border-slate-200/80 bg-white hover:border-[#0B5C4C] text-sm font-semibold cursor-pointer"
                    >
                      {processingId === stat.id
                        ? "Saving…"
                        : stat.is_approved
                          ? "Revoke"
                          : "Approve"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Deduplication */}
      {activeTab === "dedupe" && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-sm text-[#0B1F3A]">
                Catalog Deduplication Scanner
              </h3>
              <p className="text-slate-500 text-sm">
                Detect duplicate profiles or conflicting accreditation counts.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={scanningDedupe}
                onClick={() => handleRunDedupeScan("hospital")}
                className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer"
              >
                {scanningDedupe ? "Scanning..." : "Scan Hospitals"}
              </button>
              <button
                type="button"
                disabled={scanningDedupe}
                onClick={() => handleRunDedupeScan("doctor")}
                className="border border-slate-200/80 bg-[#FAFAF9] px-3.5 py-1.5 rounded-lg font-semibold text-[#0B1F3A] cursor-pointer"
              >
                Scan Doctors
              </button>
            </div>
          </div>

          {dedupeResults && (
            <div className="p-4 space-y-2 border-t border-slate-200/80">
              <div className="font-medium text-[#0B1F3A]">
                Analyzed {dedupeResults.analysis?.scanned_count}{" "}
                {dedupeResults.entity_type}s · Conflicts:{" "}
                {dedupeResults.analysis?.duplicate_pairs_found?.length || 0}
              </div>
              {dedupeResults.analysis?.duplicate_pairs_found?.map(
                (pair: any, i: number) => (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-200/80 bg-white p-3"
                  >
                    <div className="font-medium text-[#0B1F3A]">
                      {pair.entity_a_name} ↔ {pair.entity_b_name} (
                      {pair.similarity_score}%)
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      {pair.conflict_summary}
                    </p>
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
