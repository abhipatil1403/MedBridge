"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { confirmAction } from "@/components/confirmation-provider";
import { FeedbackMessage } from "@/components/feedback";

import { AccountRequestReviews } from "@/components/account-request-reviews";
import { useWorkspaceTab } from "@/hooks/use-workspace-tab";
import { useState, useEffect } from "react";
import { ComplianceReview } from "@/types/database";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Bot as Sparkles,
  ShieldCheck,
  TrendingUp,
  CopyCheck,
} from "@/components/ui-icons";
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
  const {t:uiLabel}=useInterfaceLanguage();
  const [feedback, setFeedback] = useState("");
  const [reviewSearch, setReviewSearch] = useState("");
  const [selectedReviewId, setSelectedReviewId] = useState(
    initialReviews.find((r) => r.status === "pending")?.id || "",
  );
  const [revisedText, setRevisedText] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [activeTab, setActiveTab] = useWorkspaceTab(
    ["superlatives", "outcomes", "dedupe", "privacy"] as const,
    "superlatives",
  );
  const [reviews, setReviews] = useState<ComplianceReview[]>(initialReviews);
  useRealtimeSync([
    "compliance_reviews",
    "audit_logs",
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
    if (processingId) return;
    if (
      action === "rejected" &&
      !(await confirmAction({
        title: "Reject and restrict this profile content?",
        message:
          "The reviewed content will be rejected and the profile may be blocked from public listings. Existing patient records will be retained.",
        label: "Confirm rejection",
      }))
    )
      return;
    setActionError("");
    setProcessingId(reviewId);
    try {
      let resolutionNote = `Compliance officer resolved status to ${action}`;
      let sanitizedText: string | null = null;

      if (action === "reworded") {
        sanitizedText = revisedText.trim();
        if (!sanitizedText)
          throw new Error("Enter revised wording before saving.");
        resolutionNote = "Reviewer approved revised wording.";
      }

      const res = await fetch("/api/compliance/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewId,
          action,
          resolutionNotes: resolutionNote,
          sanitizedText,
          expectedText: flaggedText,
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to persist compliance action");
      }

      const saved = await res.json();
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, ...saved.review } : r)),
      );
      setFeedback("Your decision was saved and the submitter was notified.");
    } catch (e: any) {
      setActionError(e.message || "The decision could not be saved.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatApproval = async (statId: string) => {
    if (processingId) return;
    const targetStat = outcomeStats.find((s) => s.id === statId);
    if (!targetStat) return;
    const nextApproved = !targetStat.is_approved;
    if (
      !(await confirmAction({
        title: nextApproved
          ? "Publish this outcome statistic?"
          : "Withdraw this outcome statistic?",
        message: nextApproved
          ? "This statistic will become visible to patients. Confirm that its source, population and period have been verified."
          : "This statistic will be removed from public display. Its audit record will be retained.",
        label: nextApproved ? "Confirm publication" : "Withdraw statistic",
        danger: !nextApproved,
      }))
    )
      return;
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
  const visibleReviews = pendingReviews.filter((r) =>
    `${(r as any).entity_name || ""} ${r.review_reason} ${r.flagged_text}`
      .toLowerCase()
      .includes(reviewSearch.toLowerCase()),
  );
  const selectedReview =
    visibleReviews.find((r) => r.id === selectedReviewId) || visibleReviews[0];
  useEffect(() => setRevisedText(""), [selectedReview?.id]);
  async function suggestWording() {
    if (!selectedReview || suggesting) return;
    setSuggesting(true);
    setActionError("");
    try {
      const response = await fetch("/api/ai/compliance-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: selectedReview.flagged_text }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Could not suggest wording.");
      const text = data.analysis?.reworded_compliant_text;
      if (!text?.trim())
        throw Error("No wording was suggested. Please edit manually.");
      setRevisedText(text);
    } catch (e) {
      setActionError(
        e instanceof Error ? e.message : "Could not suggest wording.",
      );
    } finally {
      setSuggesting(false);
    }
  }

  const resolvedReviews = reviews.filter((r) => r.status !== "pending");

  useEffect(() => setReviews(initialReviews), [initialReviews]);
  useEffect(() => setAuditLogs(initialAuditLogs), [initialAuditLogs]);
  useEffect(() => setOutcomeStats(initialOutcomeStats), [initialOutcomeStats]);

  return (
    <div className="space-y-5">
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
          <p><UiCopy value="Awaiting review"/></p>
          <strong>{pendingReviews.length}</strong>
        </div>
        <div>
          <p><UiCopy value="Resolved reviews"/></p>
          <strong>{resolvedReviews.length}</strong>
        </div>
        <div>
          <p><UiCopy value="Outcome claims"/></p>
          <strong>{outcomeStats.length}</strong>
        </div>
        <div>
          <p><UiCopy value="Claims awaiting approval"/></p>
          <strong>{outcomeStats.filter((s) => !s.is_approved).length}</strong>
        </div>
      </div>
      <div className="workspace-tabs">
        {[
          {
            key: "superlatives",
            label: `Submissions (${pendingReviews.length})`,
            icon: ShieldCheck,
          },
          {
            key: "outcomes",
            label: `Outcome claims (${outcomeStats.length})`,
            icon: TrendingUp,
          },
          { key: "dedupe", label: "Duplicate profiles", icon: CopyCheck },
          { key: "privacy", label: "Account requests", icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-selected={active}
              role="tab"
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

      {activeTab === "privacy" && (
        <AccountRequestReviews entries={initialAuditLogs} />
      )}
      {activeTab === "superlatives" && (
        <section>
          <div className="flex flex-wrap justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-medium"><UiCopy value="Review queue"/></h2>
              <p className="text-sm text-slate-500 mt-1">
                <UiCopy value="Choose a submission, review its contents, then record a decision."/>
              </p>
            </div>
            <input
              aria-label={uiLabel("Search profile reviews")}
              value={reviewSearch}
              onChange={(e) => setReviewSearch(e.target.value)}
              placeholder={uiLabel("Search reviews")}
              className="editorial-field !w-auto max-w-full"
            />
          </div>
          {visibleReviews.length ? (
            <div className="workspace-review-grid">
              <div
                className="workspace-review-list"
                aria-label={uiLabel("Reviews awaiting a decision")}
              >
                {visibleReviews.map((rev) => (
                  <button
                    key={rev.id}
                    aria-pressed={selectedReview?.id === rev.id}
                    onClick={() => setSelectedReviewId(rev.id)}
                  >
                    <span className="block font-medium text-sm">
                      {(rev as any).entity_name ||
                        `${rev.entity_type} · ${rev.entity_id?.slice(0, 8)}`}
                    </span>
                    <span className="block text-xs text-slate-500 mt-1 capitalize">
                      {rev.review_reason?.replaceAll("_", " ").toLowerCase()}
                    </span>
                    <span className="block text-sm text-slate-600 line-clamp-2 mt-3">
                      {rev.flagged_text}
                    </span>
                  </button>
                ))}
              </div>
              {selectedReview && (
                <article className="workspace-review-detail">
                  <div className="flex flex-wrap justify-between gap-3 border-b border-slate-200 pb-5">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">
                        {(selectedReview as any).submission_metadata?.kind ===
                        "patient_feedback"
                          ? uiLabel("Patient feedback")
                          : uiLabel("Profile submission")}
                      </p>
                      <h3>
                        {(selectedReview as any).entity_name ||
                          selectedReview.entity_type}
                      </h3>
                    </div>
                    <time className="text-sm text-slate-500">
                      {new Date(selectedReview.created_at).toLocaleDateString()}
                    </time>
                  </div>
                  <label><UiCopy value="Submitted text"/></label>
                  <p className="p-4 bg-[#f7f9f8] rounded-lg text-base leading-relaxed whitespace-pre-wrap">
                    {selectedReview.flagged_text}
                  </p>
                  {selectedReview.reviewer_notes && (
                    <p className="text-sm text-slate-500 mt-3">
                      <UiCopy value="Review note:"/> {selectedReview.reviewer_notes}
                    </p>
                  )}
                  <label htmlFor="revised-profile-wording">
                    <UiCopy value="Revised wording"/>
                  </label>
                  <textarea
                    id="revised-profile-wording"
                    className="editorial-field min-h-36"
                    value={revisedText}
                    onChange={(e) => setRevisedText(e.target.value)}
                    placeholder={uiLabel("Enter a factual revision, or request a suggestion to review.")}
                  />
                  <button
                    onClick={suggestWording}
                    disabled={suggesting || !!processingId}
                    className="text-sm text-[#0B5C4C] mt-3"
                  >
                    {suggesting ? uiLabel("Preparing suggestion…") : uiLabel("Suggest wording")}
                  </button>
                  <p className="mt-2 text-xs text-slate-500">
                    <UiCopy value="Suggestions need your review before publication."/>
                  </p>
                  <div className="border-t border-slate-200 mt-6 pt-5 flex flex-wrap gap-3">
                    <button
                      className="editorial-button"
                      disabled={
                        !!processingId || suggesting || !revisedText.trim()
                      }
                      onClick={() =>
                        handleAction(
                          selectedReview.id,
                          "reworded",
                          selectedReview.flagged_text,
                        )
                      }
                    >
                      {processingId === selectedReview.id
                        ? uiLabel("Saving…")
                        : uiLabel("Save revised wording")}
                    </button>
                    <button
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm"
                      disabled={!!processingId || suggesting}
                      onClick={() =>
                        handleAction(
                          selectedReview.id,
                          "approved",
                          selectedReview.flagged_text,
                        )
                      }
                    >
                      <UiCopy value="Approve original"/>
                    </button>
                    <button
                      className="rounded-full border border-rose-200 text-rose-700 px-4 py-2 text-sm"
                      disabled={!!processingId || suggesting}
                      onClick={() =>
                        handleAction(
                          selectedReview.id,
                          "rejected",
                          selectedReview.flagged_text,
                        )
                      }
                    >
                      {(selectedReview as any).submission_metadata?.kind ===
                      "patient_feedback"
                        ? uiLabel("Reject feedback")
                        : uiLabel("Block profile")}
                    </button>
                  </div>
                </article>
              )}
            </div>
          ) : (
            <div className="workspace-empty">
              {reviewSearch
                ? uiLabel("No reviews match your search.")
                : uiLabel("No profile reviews are waiting for a decision.")}
            </div>
          )}
          {resolvedReviews.length > 0 && (
            <section className="mt-8 border-t border-slate-200 pt-5">
              <header className=" text-sm font-medium">
                <UiCopy value="Resolved reviews ("/>{resolvedReviews.length})
              </header>
              <div className="divide-y divide-slate-100 mt-4">
                {resolvedReviews.map((r) => (
                  <div
                    key={r.id}
                    className="py-4 flex flex-wrap gap-4 justify-between"
                  >
                    <p className="text-sm max-w-xl">
                      {(r as any).entity_name || r.flagged_text}
                    </p>
                    <span className="text-sm text-[#0B5C4C] capitalize">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>
      )}

      {/* Tab 2: Outcome Statistics */}
      {activeTab === "outcomes" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-x-auto text-sm">
          <table className="w-full text-left">
            <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase text-slate-500">
              <tr>
                <th className="p-3.5"><UiCopy value="Provider"/></th>
                <th className="p-3.5"><UiCopy value="Metric"/></th>
                <th className="p-3.5"><UiCopy value="Value"/></th>
                <th className="p-3.5"><UiCopy value="Source"/></th>
                <th className="p-3.5"><UiCopy value="Status"/></th>
                <th className="p-3.5"><UiCopy value="Action"/></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {outcomeStats.map((stat) => (
                <tr key={stat.id} className="hover:bg-[#FAFAF9]">
                  <td className="p-3.5 font-semibold text-[#0B1F3A]">
                    {stat.hospital?.name ||
                      stat.doctor?.full_name ||
                      "Provider not specified"}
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
                      {stat.is_approved ? uiLabel("Approved") : uiLabel("Pending")}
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
                        ? uiLabel("Saving…")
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
                <UiCopy value="Find duplicate profiles"/>
              </h3>
              <p className="text-slate-500 text-sm">
                <UiCopy value="Detect duplicate profiles or conflicting accreditation counts."/>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={scanningDedupe}
                onClick={() => handleRunDedupeScan("hospital")}
                className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer"
              >
                {scanningDedupe ? uiLabel("Scanning...") : uiLabel("Scan Hospitals")}
              </button>
              <button
                type="button"
                disabled={scanningDedupe}
                onClick={() => handleRunDedupeScan("doctor")}
                className="border border-slate-200/80 bg-[#FAFAF9] px-3.5 py-1.5 rounded-lg font-semibold text-[#0B1F3A] cursor-pointer"
              >
                <UiCopy value="Scan Doctors"/>
              </button>
            </div>
          </div>

          {dedupeResults && (
            <div className="p-4 space-y-2 border-t border-slate-200/80">
              <div className="font-medium text-[#0B1F3A]">
                <UiCopy value="Analyzed"/> {dedupeResults.analysis?.scanned_count}{" "}
                {dedupeResults.entity_type}<UiCopy value="s · Conflicts:"/>{" "}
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
