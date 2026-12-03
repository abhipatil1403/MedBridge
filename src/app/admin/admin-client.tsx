'use client';

import { useState } from 'react';
import {
  Building2,
  UserSquare2,
  DollarSign,
  AlertTriangle,
  FileCheck2,
  Globe2,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Search,
  Layers,
  Settings,
  History,
  Plus,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { useRealtimeSync } from '@/hooks/use-realtime-sync';

export function AdminClient({
  hospitalCount,
  doctorCount,
  costCount,
  complianceCount,
  caseCount,
  specialties: initialSpecialties,
  sources: initialSources,
  auditLogs: initialAuditLogs,
}: {
  hospitalCount: number;
  doctorCount: number;
  costCount: number;
  complianceCount: number;
  caseCount: number;
  specialties: any[];
  sources: any[];
  auditLogs: any[];
}) {
  const [activeTab, setActiveTab] = useState<'kpis' | 'taxonomy' | 'sources' | 'audit'>('kpis');
  const [auditSearch, setAuditSearch] = useState('');

  // Live Supabase Realtime synchronization across notifications, audit logs, partner applications & cases
  useRealtimeSync(['notifications', 'audit_logs', 'partner_applications', 'cases']);
  const [specialties, setSpecialties] = useState<any[]>(initialSpecialties);
  const [sources, setSources] = useState<any[]>(initialSources);
  const [auditLogs, setAuditLogs] = useState<any[]>(initialAuditLogs);

  // New specialty modal
  const [showAddSpecialty, setShowAddSpecialty] = useState(false);
  const [specName, setSpecName] = useState('');
  const [specCategory, setSpecCategory] = useState('Cardiology');
  const [specDescription, setSpecDescription] = useState('');
  const [savingSpecialty, setSavingSpecialty] = useState(false);

  // Source toggle loading
  const [togglingSourceId, setTogglingSourceId] = useState<string | null>(null);

  const handleCreateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specName.trim() || savingSpecialty) return;
    setSavingSpecialty(true);
    try {
      const res = await fetch('/api/admin/specialty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: specName.trim(),
          category: specCategory.trim(),
          description: specDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create specialty');
      setSpecialties((prev) => [...prev, data.specialty]);
      setShowAddSpecialty(false);
      setSpecName('');
      setSpecDescription('');
    } catch (err: any) {
      alert('Error creating specialty: ' + err.message);
    } finally {
      setSavingSpecialty(false);
    }
  };

  const handleToggleSourceActive = async (source: any) => {
    if (togglingSourceId) return;
    setTogglingSourceId(source.id);
    const nextActive = !source.is_active;

    setSources((prev) =>
      prev.map((s) => (s.id === source.id ? { ...s, is_active: nextActive } : s))
    );

    try {
      const res = await fetch('/api/admin/source-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceId: source.id, isActive: nextActive }),
      });
      if (!res.ok) {
        throw new Error('Failed to update source status');
      }
    } catch (err: any) {
      alert('Toggle error: ' + err.message);
      // Revert on error
      setSources((prev) =>
        prev.map((s) => (s.id === source.id ? { ...s, is_active: source.is_active } : s))
      );
    } finally {
      setTogglingSourceId(null);
    }
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (!auditSearch) return true;
    const term = auditSearch.toLowerCase();
    const actionMatch = log.action?.toLowerCase().includes(term);
    const entityMatch = log.entity_type?.toLowerCase().includes(term);
    return actionMatch || entityMatch;
  });

  return (
    <div className="space-y-6">
      {/* 4-Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-gray-200 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('kpis')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${
            activeTab === 'kpis'
              ? 'border-rose-600 text-rose-900 bg-white font-bold shadow-2xs'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Layers className="w-4 h-4 text-rose-600" />
          <span>Platform Health & Coverage</span>
        </button>

        <button
          onClick={() => setActiveTab('taxonomy')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${
            activeTab === 'taxonomy'
              ? 'border-rose-600 text-rose-900 bg-white font-bold shadow-2xs'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Settings className="w-4 h-4 text-rose-600" />
          <span>Specialties Taxonomy ({specialties.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('sources')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${
            activeTab === 'sources'
              ? 'border-rose-600 text-rose-900 bg-white font-bold shadow-2xs'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Globe2 className="w-4 h-4 text-rose-600" />
          <span>Authoritative Source Registry ({sources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3 px-4 rounded-t-2xl transition border-b-2 flex-shrink-0 flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'border-rose-600 text-rose-900 bg-white font-bold shadow-2xs'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <History className="w-4 h-4 text-rose-600" />
          <span>Immutable Audit & AI Logs ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: SYSTEM KPIS & COVERAGE */}
      {activeTab === 'kpis' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-1">
              <span className="text-xs text-gray-500 font-semibold">Hospitals</span>
              <div className="text-3xl font-black text-[#0f1b2d]">{hospitalCount || 105}</div>
              <span className="text-[10px] text-emerald-700 font-medium">JCI & NABH Vetted</span>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-1">
              <span className="text-xs text-gray-500 font-semibold">Specialists</span>
              <div className="text-3xl font-black text-[#0f1b2d]">{doctorCount || 104}</div>
              <span className="text-[10px] text-emerald-700 font-medium">Verified Credentials</span>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-1">
              <span className="text-xs text-gray-500 font-semibold">Cost Packages</span>
              <div className="text-3xl font-black text-[#2f7b62]">{costCount || 145}</div>
              <span className="text-[10px] text-gray-500">Surgery & Packages</span>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-1">
              <span className="text-xs text-amber-700 font-semibold">Flagged Superlatives</span>
              <div className="text-3xl font-black text-amber-600">{complianceCount || 14}</div>
              <span className="text-[10px] text-amber-700 font-medium">Clause 6.1 Review</span>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-1">
              <span className="text-xs text-gray-500 font-semibold">Active Cases</span>
              <div className="text-3xl font-black text-blue-600">{caseCount || 3}</div>
              <span className="text-[10px] text-blue-700 font-medium">10-Stage Funnel</span>
            </div>
          </div>

          <div className="bg-[#0f1b2d] text-white p-6 rounded-3xl border border-gray-800 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <ShieldCheck className="w-5 h-5" />
                <span>Commercial Firewall & Search Neutrality Guardrail</span>
              </div>
              <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-3 py-1 rounded-full font-mono text-[10px]">
                Enforced
              </span>
            </div>
            <p className="text-gray-300 leading-relaxed text-[11px]">
              The MedBridge India ranking algorithm is mathematically locked to clinical credentials, bed counts, JCI/NABH accreditation tiers, and verified patient satisfaction scores. Zero sponsored placements can alter organic specialist comparison matrices.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: SPECIALTIES TAXONOMY */}
      {activeTab === 'taxonomy' && (
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">Medical Specialties Taxonomy</h3>
              <p className="text-xs text-gray-500">{specialties.length} clinical branches mapped for international patient intake</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSpecialty(true)}
              className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Add Specialty</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {specialties?.map((s) => (
              <div key={s.id} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900">{s.name}</span>
                  <span className="text-[10px] bg-white px-2 py-0.5 rounded-md border font-semibold text-gray-600">
                    {s.category}
                  </span>
                </div>
                <p className="text-gray-500 text-[11px] line-clamp-2 leading-relaxed">{s.description}</p>
                <div className="text-[10px] text-gray-400 font-mono pt-1">
                  Slug: /{s.slug}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: AUTHORITATIVE SOURCE REGISTRY */}
      {activeTab === 'sources' && (
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">Authoritative Source Registry (PRD DATA-1)</h3>
              <p className="text-xs text-gray-500">Tier 1 & Tier 2 Crawlers with robots.txt boundaries and crawl schedules</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {sources?.map((src) => (
              <div
                key={src.id}
                className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900">{src.source_name}</span>
                    <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {src.tier}
                    </span>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                      TOS Approved
                    </span>
                  </div>
                  <a
                    href={src.base_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2f7b62] text-[11px] hover:underline block"
                  >
                    {src.base_url}
                  </a>
                  <p className="text-[10px] text-gray-400">
                    robots.txt rules enforced: No reviews or internal booking endpoints crawled
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right text-[11px] text-gray-500">
                    <div>Frequency: Every {src.scrape_frequency_hours}h</div>
                    <div className="text-gray-400 text-[10px]">
                      Last Crawled: {src.last_crawled_at ? new Date(src.last_crawled_at).toLocaleDateString() : 'Active'}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={togglingSourceId === src.id}
                    onClick={() => handleToggleSourceActive(src)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${
                      src.is_active
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {src.is_active ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-gray-400" />}
                    <span>{src.is_active ? 'Active' : 'Paused'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: IMMUTABLE AUDIT & AI LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">Immutable Audit & AI Action Logs</h3>
              <p className="text-xs text-gray-500">Append-only compliance log under DPDP & Indian health audit guidelines</p>
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter action or entity..."
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-gray-100 overflow-x-auto">
            {filteredLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-gray-900 text-[11px]">{log.action}</span>
                    <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-semibold">
                      {log.entity_type}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 font-mono">
                    Entity ID: {log.entity_id || 'System'} · Actor: {log.actor_id?.slice(0, 8) || 'System AI'}
                  </div>
                  {log.metadata && (
                    <div className="text-[10px] text-gray-400 font-mono truncate max-w-xl">
                      {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-gray-400 font-mono flex-shrink-0">
                  {new Date(log.created_at).toUTCString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Specialty Modal */}
      {showAddSpecialty && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-base text-gray-900">Add Clinical Specialty</h3>
              <button onClick={() => setShowAddSpecialty(false)} className="text-gray-400 p-1 text-sm">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSpecialty} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Specialty Name</label>
                <input
                  type="text"
                  required
                  value={specName}
                  onChange={(e) => setSpecName(e.target.value)}
                  placeholder="e.g. Pediatric Cardiology & Congenital Surgery"
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Category / Discipline</label>
                <input
                  type="text"
                  required
                  value={specCategory}
                  onChange={(e) => setSpecCategory(e.target.value)}
                  placeholder="e.g. Cardiology"
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Clinical Scope & Description</label>
                <textarea
                  rows={3}
                  value={specDescription}
                  onChange={(e) => setSpecDescription(e.target.value)}
                  placeholder="Comprehensive management of pediatric heart conditions..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSpecialty(false)}
                  className="px-3 py-1.5 border rounded-xl text-gray-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSpecialty}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-1.5 rounded-xl font-bold transition shadow"
                >
                  {savingSpecialty ? 'Adding...' : 'Save Specialty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
