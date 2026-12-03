'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Case, CaseStage } from '@/types/database';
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
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { useRealtimeSync } from '@/hooks/use-realtime-sync';

const STAGES: { key: CaseStage; title: string; color: string }[] = [
  { key: '1_new_inquiry', title: '1. New Inquiry', color: 'border-blue-400 bg-blue-50/40' },
  { key: '2_qualification', title: '2. Qualification', color: 'border-indigo-400 bg-indigo-50/40' },
  { key: '3_options_shared', title: '3. Options Shared', color: 'border-purple-400 bg-purple-50/40' },
  { key: '4_quote_requested', title: '4. Quote Requested', color: 'border-amber-400 bg-amber-50/40' },
  { key: '5_quote_sent', title: '5. Quote Sent', color: 'border-emerald-500 bg-emerald-50/40' },
  { key: '6_booking_confirmed', title: '6. Booking Confirmed', color: 'border-teal-400 bg-teal-50/40' },
  { key: '7_travel_planning', title: '7. Travel Planning', color: 'border-cyan-400 bg-cyan-50/40' },
  { key: '8_in_treatment', title: '8. In Treatment', color: 'border-rose-400 bg-rose-50/40' },
  { key: '9_post_treatment_followup', title: '9. Post-Treatment Followup', color: 'border-orange-400 bg-orange-50/40' },
  { key: '10_closed', title: '10. Closed', color: 'border-green-500 bg-green-50/40' },
];

export function OpsCasesClient({ initialCases }: { initialCases: Case[] }) {
  const [cases, setCases] = useState<Case[]>(initialCases);

  // Live Supabase Realtime synchronization across all case lifecycle events
  useRealtimeSync(['cases', 'quotes', 'quote_requests', 'teleconsultations', 'case_messages', 'logistics_tasks']);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUrgency, setSelectedUrgency] = useState('');
  const [selectedTier, setSelectedTier] = useState('');

  // Deduplication Modal State (CASE-7)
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

  // SLA Watchdog: Check if case is stalled >24 hours in early stages (CASE-5)
  const isStalledSLA = (c: Case) => {
    if (['1_new_inquiry', '2_qualification'].includes(c.stage)) {
      const createdTime = new Date(c.created_at).getTime();
      const hoursElapsed = (Date.now() - createdTime) / (1000 * 60 * 60);
      return hoursElapsed > 24;
    }
    return false;
  };

  const advanceStage = async (caseId: string) => {
    const targetCase = cases.find((c) => c.id === caseId);
    if (!targetCase) return;
    const currentIdx = STAGES.findIndex((s) => s.key === targetCase.stage);
    if (currentIdx >= STAGES.length - 1) return;
    const nextStage = STAGES[currentIdx + 1].key;

    // Optimistic update
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, stage: nextStage } : c))
    );

    try {
      const res = await fetch('/api/cases/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId, nextStage }),
      });
      if (!res.ok) {
        const data = await res.json();
        console.warn('Stage advance error:', data.error);
      }
    } catch (e: any) {
      console.error('Failed to persist stage:', e);
    }
  };

  const handleRunDedupeScan = async () => {
    setCheckingDedupe(true);
    setShowDedupeModal(true);
    try {
      const activeCase = cases[0];
      const res = await fetch('/api/ai/dedupe-inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_name: (activeCase?.patient as any)?.full_name || 'Amara Al-Mansoor',
          phone: (activeCase?.patient as any)?.phone || '+971-50-1234567',
          email: (activeCase?.patient as any)?.email || 'patient@gmail.com',
          condition_summary: activeCase?.condition_summary || 'Heart valve and bypass surgery',
          current_case_id: activeCase?.id,
        }),
      });
      const data = await res.json();
      setDedupeResult(data);
    } catch (e: any) {
      alert('Error scanning duplicate inquiries: ' + e.message);
    } finally {
      setCheckingDedupe(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SLA Alert Counter Banner */}
      {cases.some(isStalledSLA) && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-900 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <span>
              <strong>24-Hour SLA Watchdog Alert (CASE-5):</strong> One or more inquiries have exceeded our 24h qualification SLA window. Please review and dispatch preliminary clinical opinions immediately.
            </span>
          </div>
          <button
            type="button"
            onClick={handleRunDedupeScan}
            className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 flex-shrink-0 transition"
          >
            <CopyCheck className="w-3.5 h-3.5" />
            <span>Check Duplicate Inquiries</span>
          </button>
        </div>
      )}

      {/* Control bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search case #, patient, condition..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handleRunDedupeScan}
            className="bg-[#f0fdfa] border border-[#2f7b62]/30 text-[#2f7b62] hover:bg-[#e0f7f3] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <CopyCheck className="w-4 h-4" />
            <span>Run Duplicate Inquiry Check</span>
          </button>

          {/* Urgency */}
          <select
            value={selectedUrgency}
            onChange={(e) => setSelectedUrgency(e.target.value)}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none"
          >
            <option value="">All Urgency Levels</option>
            <option value="routine">Routine</option>
            <option value="urgent">Urgent</option>
            <option value="critical">Critical Emergency</option>
          </select>

          {/* Tier */}
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none"
          >
            <option value="">All Care Tiers</option>
            <option value="Free">Free / Self-Serve</option>
            <option value="Assisted">Assisted Care</option>
            <option value="Concierge">VIP Concierge</option>
          </select>

          {/* View toggle */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'kanban' ? 'bg-white shadow text-[#2f7b62]' : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Kanban Board"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'table' ? 'bg-white shadow text-[#2f7b62]' : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-6 pt-1">
          <div className="flex gap-4 min-w-max">
            {STAGES.map((col) => {
              const colCases = filteredCases.filter((c) => c.stage === col.key);
              return (
                <div
                  key={col.key}
                  className="w-72 flex-shrink-0 bg-white rounded-3xl p-4 border border-gray-200 shadow-2xs flex flex-col space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="font-extrabold text-xs text-gray-900">{col.title}</span>
                    <span className="bg-gray-100 text-gray-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {colCases.length}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[680px]">
                    {colCases.map((c) => {
                      const stalled = isStalledSLA(c);
                      return (
                        <div
                          key={c.id}
                          className={`bg-gray-50 rounded-2xl p-4 border space-y-3 hover:shadow-sm transition ${
                            c.emergency_flagged
                              ? 'border-rose-400 bg-rose-50/30'
                              : stalled
                              ? 'border-amber-400 bg-amber-50/30 ring-1 ring-amber-300'
                              : 'border-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-gray-900">
                              {c.case_number}
                            </span>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                c.urgency_level === 'urgent'
                                  ? 'bg-amber-100 text-amber-800'
                                  : c.urgency_level === 'critical'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {c.urgency_level}
                            </span>
                          </div>

                          {/* Stalled SLA Badge */}
                          {stalled && (
                            <div className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>&gt;24h SLA Breached</span>
                            </div>
                          )}

                          <div className="text-xs font-semibold text-[#2f7b62]">
                            {c.target_specialty}
                          </div>

                          <p className="text-[11px] text-gray-600 line-clamp-2 leading-relaxed">
                            {c.condition_summary}
                          </p>

                          <div className="text-[11px] text-gray-500 flex items-center justify-between pt-1 border-t border-gray-200">
                            <span>Target:</span>
                            <PriceDisplay
                              amount={c.budget_min_usd || 4500}
                              maxAmount={c.budget_max_usd || 7500}
                              className="font-bold text-gray-800 text-[11px]"
                            />
                          </div>

                          <div className="pt-2 flex items-center justify-between gap-2">
                            <Link
                              href={`/ops/cases/${c.id}`}
                              className="text-xs bg-[#2f7b62] hover:bg-[#266450] text-white px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1 shadow-2xs"
                            >
                              <span>Workspace</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => advanceStage(c.id)}
                              className="text-[10px] bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 px-2 py-1.5 rounded-xl font-bold"
                              title="Advance to Next Stage"
                            >
                              Advance →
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
        <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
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
            <tbody className="divide-y divide-gray-100">
              {filteredCases.map((c) => {
                const stalled = isStalledSLA(c);
                return (
                  <tr key={c.id} className="hover:bg-gray-50/60 transition">
                    <td className="p-4 font-mono font-bold text-gray-900">{c.case_number}</td>
                    <td className="p-4">
                      <span className="bg-[#f0fdfa] text-[#2f7b62] font-bold px-2.5 py-1 rounded-full text-[10px] border border-[#2f7b62]/20">
                        {c.stage.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-4 max-w-xs">
                      <div className="font-bold text-gray-900">{c.target_specialty}</div>
                      <p className="text-gray-500 text-[11px] truncate">{c.condition_summary}</p>
                    </td>
                    <td className="p-4 text-gray-700 font-medium">
                      {c.preferred_cities?.join(', ') || 'Delhi NCR'}
                    </td>
                    <td className="p-4">
                      <PriceDisplay
                        amount={c.budget_min_usd || 4500}
                        maxAmount={c.budget_max_usd || 7500}
                        className="font-bold text-gray-800"
                      />
                    </td>
                    <td className="p-4">
                      {stalled ? (
                        <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>&gt;24h Stalled</span>
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold text-[11px]">Normal SLA</span>
                      )}
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/ops/cases/${c.id}`}
                        className="bg-[#2f7b62] text-white px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1 shadow-2xs"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Duplicate Inquiry Modal (CASE-7) */}
      {showDedupeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <CopyCheck className="w-5 h-5 text-[#2f7b62]" />
                <h3 className="font-extrabold text-base text-gray-900">
                  Duplicate Inquiry Analysis (CASE-7)
                </h3>
              </div>
              <button onClick={() => setShowDedupeModal(false)} className="text-gray-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkingDedupe ? (
              <div className="py-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[#2f7b62] animate-spin mx-auto" />
                <p className="text-xs text-gray-600">Cross-referencing phone numbers, emails, and clinical intake notes...</p>
              </div>
            ) : dedupeResult ? (
              <div className="space-y-3 text-xs">
                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    dedupeResult.is_duplicate
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <div className="font-bold text-sm">
                    {dedupeResult.is_duplicate ? '⚠️ Duplicate Inquiries Detected' : '✅ No Duplicate Found'}
                  </div>
                  <p>{dedupeResult.match_rationale || dedupeResult.recommendation}</p>
                  <div className="text-[11px] pt-1 font-mono">
                    Match Confidence: {dedupeResult.confidence_score}% · Action: {dedupeResult.recommended_action}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setShowDedupeModal(false)}
                    className="bg-[#2f7b62] text-white px-4 py-2 rounded-xl font-bold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
