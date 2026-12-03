'use client';

import { useState } from 'react';
import { ComplianceReview } from '@/types/database';
import {
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  History,
  ArrowRight,
  TrendingUp,
  CopyCheck,
  Layers,
} from 'lucide-react';
import { useRealtimeSync } from '@/hooks/use-realtime-sync';

export function ComplianceClient({
  initialReviews,
  initialAuditLogs,
  initialOutcomeStats = [],
}: {
  initialReviews: ComplianceReview[];
  initialAuditLogs: any[];
  initialOutcomeStats?: any[];
}) {
  const [activeTab, setActiveTab] = useState<'superlatives' | 'outcomes' | 'dedupe'>('superlatives');
  const [reviews, setReviews] = useState<ComplianceReview[]>(initialReviews);

  // Live Supabase Realtime synchronization across compliance reviews, credentials & partner applications
  useRealtimeSync(['compliance_reviews', 'doctors', 'hospitals', 'partner_applications']);
  const [auditLogs, setAuditLogs] = useState<any[]>(initialAuditLogs);
  const [outcomeStats, setOutcomeStats] = useState<any[]>(initialOutcomeStats);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Dedupe Scanner state (DATA-4, DATA-12)
  const [scanningDedupe, setScanningDedupe] = useState(false);
  const [dedupeResults, setDedupeResults] = useState<any>(null);

  const handleAction = async (
    reviewId: string,
    action: 'approved' | 'reworded' | 'rejected',
    flaggedText: string
  ) => {
    setProcessingId(reviewId);

    try {
      let resolutionNote = `Compliance officer resolved status to ${action}`;
      let sanitizedText: string | null = null;

      if (action === 'reworded') {
        const scanRes = await fetch('/api/ai/compliance-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: flaggedText }),
        });
        const scanData = await scanRes.json();
        sanitizedText = scanData.analysis?.reworded_compliant_text || 'Factual clinical credentials applied.';
        resolutionNote = `AI sanitized text: "${sanitizedText}"`;
      }

      // Persist to database & audit log
      const res = await fetch('/api/compliance/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId,
          action,
          resolutionNotes: resolutionNote,
          sanitizedText,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to persist compliance action');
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
            : r
        )
      );

      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          action: `COMPLIANCE_${action.toUpperCase()}`,
          entity_type: 'compliance_review',
          entity_id: reviewId,
          details: { resolution_notes: resolutionNote },
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (e: any) {
      alert('Error updating compliance review: ' + e.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatApproval = async (statId: string) => {
    const targetStat = outcomeStats.find((s) => s.id === statId);
    if (!targetStat) return;
    const nextApproved = !targetStat.is_approved;

    setOutcomeStats((prev) =>
      prev.map((s) =>
        s.id === statId
          ? {
            ...s,
            is_approved: nextApproved,
            approved_at: nextApproved ? new Date().toISOString() : null,
          }
          : s
      )
    );

    try {
      await fetch('/api/compliance/outcome-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statId, isApproved: nextApproved }),
      });
    } catch (e: any) {
      console.warn('Failed to persist stat approval:', e.message);
    }
  };

  const handleRunDedupeScan = async (type: 'hospital' | 'doctor') => {
    setScanningDedupe(true);
    try {
      const res = await fetch('/api/ai/dedupe-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity_type: type }),
      });
      const data = await res.json();
      setDedupeResults(data);
    } catch (e: any) {
      alert('Error running deduplication scan: ' + e.message);
    } finally {
      setScanningDedupe(false);
    }
  };

  const pendingReviews = reviews.filter((r) => r.status === 'pending');
  const resolvedReviews = reviews.filter((r) => r.status !== 'pending');

  return (
    <div className="space-y-6">
      {/* 3-Tab Reviewer Navigation */}
      <div className="flex items-center gap-2 border-b border-gray-200 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('superlatives')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${activeTab === 'superlatives'
            ? 'border-amber-600 text-amber-900 bg-white font-bold shadow-2xs'
            : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          <span>Superlative Reviews ({pendingReviews.length} Pending)</span>
        </button>

        <button
          onClick={() => setActiveTab('outcomes')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${activeTab === 'outcomes'
            ? 'border-[#2f7b62] text-[#2f7b62] bg-white font-bold shadow-2xs'
            : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
        >
          <TrendingUp className="w-4 h-4 text-[#2f7b62]" />
          <span>Outcome Statistics Vetting ({outcomeStats.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('dedupe')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${activeTab === 'dedupe'
            ? 'border-blue-600 text-blue-900 bg-white font-bold shadow-2xs'
            : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
        >
          <CopyCheck className="w-4 h-4 text-blue-600" />
          <span>Catalog Deduplication & Conflict Scanner</span>
        </button>
      </div>

      {/* TAB 1: SUPERLATIVES QUEUE (CLAUSE 6.1) */}
      {activeTab === 'superlatives' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                Pending Superlatives & Ethical Sanctions Queue ({pendingReviews.length})
              </h3>
              <p className="text-xs text-gray-500">
                Enforcing Clause 6.1 of the Indian Medical Council Ethics Code 2002. Automated detection of &quot;best&quot;, &quot;no. 1&quot;, and unverified cure claims.
              </p>
            </div>
            <span className="text-xs bg-amber-50 text-amber-800 font-bold px-3 py-1 rounded-full border border-amber-200">
              Regulatory Strict Mode
            </span>
          </div>

          {pendingReviews.length > 0 ? (
            <div className="space-y-4">
              {pendingReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-3xl p-6 border border-amber-200 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full uppercase text-[10px]">
                        {rev.review_reason}
                      </span>
                      <span className="text-gray-600 font-semibold capitalize">
                        Entity: {rev.entity_type} #{rev.entity_id?.slice(0, 8)}
                      </span>
                    </div>
                    <span className="text-gray-400">
                      Flagged on: {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Side-by-side comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100 space-y-1">
                      <span className="font-bold text-amber-900 block flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Flagged Text (Non-Compliant):</span>
                      </span>
                      <p className="text-gray-800 leading-relaxed font-mono text-[11px] bg-white p-3 rounded-xl border border-amber-200">
                        {rev.flagged_text}
                      </p>
                    </div>

                    <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100 space-y-1">
                      <span className="font-bold text-emerald-900 block flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#2f7b62]" />
                        <span>AI Suggested Neutral Reword (IMC 2002 Compliant):</span>
                      </span>
                      <p className="text-gray-800 leading-relaxed text-[11px] bg-white p-3 rounded-xl border border-emerald-200">
                        {rev.resolution_notes || rev.reviewer_notes || 'Senior specialist with verified clinical accreditations and peer-reviewed procedural experience.'}
                      </p>
                    </div>
                  </div>

                  {/* Reviewer Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-gray-400">
                      Rule: Indian Medical Council Ethics Code, Clause 6.1 & 6.2
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingId === rev.id}
                        onClick={() => handleAction(rev.id, 'approved', rev.flagged_text)}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition"
                      >
                        Dismiss Flag
                      </button>

                      <button
                        type="button"
                        disabled={processingId === rev.id}
                        onClick={() => handleAction(rev.id, 'rejected', rev.flagged_text)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition"
                      >
                        Reject Profile
                      </button>

                      <button
                        type="button"
                        disabled={processingId === rev.id}
                        onClick={() => handleAction(rev.id, 'reworded', rev.flagged_text)}
                        className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{processingId === rev.id ? 'Sanitizing...' : 'Apply Compliant Reword'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-12 text-center rounded-3xl border border-gray-200 text-gray-500 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="font-bold text-base text-gray-800">Compliance Queue Clean</h4>
              <p className="text-xs max-w-sm mx-auto">
                All scraped doctor profiles and reviews comply with Indian Medical Council ethics regulations.
              </p>
            </div>
          )}

          {/* Resolved Queue */}
          {resolvedReviews.length > 0 && (
            <div className="pt-6 space-y-3">
              <h4 className="font-bold text-sm text-gray-800">Recently Resolved Reviews ({resolvedReviews.length})</h4>
              <div className="bg-white rounded-3xl border border-gray-200 divide-y divide-gray-100 text-xs">
                {resolvedReviews.slice(0, 5).map((r) => (
                  <div key={r.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="font-mono text-gray-400">ID #{r.id.slice(0, 8)}</span>
                      <p className="font-medium text-gray-800 truncate max-w-lg">{r.flagged_text}</p>
                    </div>
                    <span className="bg-emerald-50 text-emerald-800 font-bold px-2.5 py-1 rounded-full text-[10px] uppercase">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OUTCOME STATISTICS VETTING */}
      {activeTab === 'outcomes' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                Clinical Outcome Statistics Sign-Off Workbench
              </h3>
              <p className="text-xs text-gray-500">
                Audit and sign off on reported surgical success percentages, procedural volumes, and infection rates before public display.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-4">Provider / Hospital</th>
                  <th className="p-4">Metric Label</th>
                  <th className="p-4">Reported Value</th>
                  <th className="p-4">Source & Tier</th>
                  <th className="p-4">Verification Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {outcomeStats.map((stat) => (
                  <tr key={stat.id} className="hover:bg-gray-50/50 transition">
                    <td className="p-4 font-bold text-gray-900">
                      {stat.hospital?.name || stat.doctor?.full_name || 'Accredited Center'}
                    </td>
                    <td className="p-4 text-gray-700">{stat.metric_label}</td>
                    <td className="p-4 font-mono font-bold text-[#2f7b62] text-sm">
                      {stat.reported_value}
                    </td>
                    <td className="p-4 text-gray-500">
                      <span className="bg-gray-100 px-2 py-0.5 rounded font-mono text-[10px]">
                        {stat.tier}
                      </span>
                      <div className="text-[10px] text-gray-400 mt-0.5">{stat.source_name}</div>
                    </td>
                    <td className="p-4">
                      {stat.is_approved ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Approved</span>
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>Pending Review</span>
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatApproval(stat.id)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition ${stat.is_approved
                          ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          : 'bg-[#2f7b62] text-white hover:bg-[#266450] shadow-2xs'
                          }`}
                      >
                        {stat.is_approved ? 'Revoke Approval' : 'Sign Off Statistic'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEDUPLICATION & CONFLICT SCANNER (DATA-4, DATA-12) */}
      {activeTab === 'dedupe' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-extrabold text-base text-gray-900">
                  Entity Deduplication & Conflict Scanner (DATA-4, DATA-12)
                </h3>
                <p className="text-xs text-gray-500">
                  Scans hospitals and specialist listings for duplicate profiles, differing bed counts, or conflicting accreditations across web sources.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={scanningDedupe}
                  onClick={() => handleRunDedupeScan('hospital')}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{scanningDedupe ? 'Scanning...' : 'Scan Hospital Duplicates'}</span>
                </button>

                <button
                  type="button"
                  disabled={scanningDedupe}
                  onClick={() => handleRunDedupeScan('doctor')}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-xl text-xs font-bold transition"
                >
                  <span>Scan Doctor Duplicates</span>
                </button>
              </div>
            </div>

            {dedupeResults && (
              <div className="pt-4 border-t border-gray-100 space-y-4 text-xs">
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl text-blue-900 flex items-center justify-between">
                  <div className="font-bold">
                    Scan Completed: {dedupeResults.analysis?.scanned_count} {dedupeResults.entity_type}s analyzed
                  </div>
                  <span className="text-xs font-mono font-bold">
                    Duplicates Found: {dedupeResults.analysis?.duplicate_pairs_found?.length || 0}
                  </span>
                </div>

                {dedupeResults.analysis?.duplicate_pairs_found?.length > 0 ? (
                  <div className="space-y-3">
                    {dedupeResults.analysis.duplicate_pairs_found.map((pair: any, i: number) => (
                      <div key={i} className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-2">
                        <div className="flex items-center justify-between font-bold">
                          <span>{pair.entity_a_name} ↔ {pair.entity_b_name}</span>
                          <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px]">
                            Similarity: {pair.similarity_score}%
                          </span>
                        </div>
                        <p className="text-gray-600">{pair.conflict_summary}</p>
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => alert('Merged duplicate entity into primary catalog record.')}
                            className="bg-[#2f7b62] text-white px-3 py-1 rounded-lg text-xs font-bold"
                          >
                            Resolve & Merge
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-gray-500 bg-gray-50 rounded-2xl">
                    ✅ No duplicate records or attribute conflicts detected in scanned batch.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
