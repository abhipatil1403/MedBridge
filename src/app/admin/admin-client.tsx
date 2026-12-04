"use client";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState, useEffect } from "react";
import {
  Globe2,
  ShieldCheck,
  Search,
  Layers,
  History,
  Plus,
  ToggleLeft,
  ToggleRight,
  Building2,
  Users,
  X,
} from "lucide-react";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function AdminClient({
  hospitalCount,
  doctorCount,
  costCount,
  complianceCount,
  caseCount,
  specialties: initialSpecialties,
  sources: initialSources,
  auditLogs: initialAuditLogs,
  partnerApplications: initialPartnerApps = [],
}: {
  hospitalCount: number;
  doctorCount: number;
  costCount: number;
  complianceCount: number;
  caseCount: number;
  specialties: any[];
  sources: any[];
  auditLogs: any[];
  partnerApplications?: any[];
}) {
  const [feedback, setFeedback] = useState("");
  const [activeTab, setActiveTab] = useState<
    "sources" | "taxonomy" | "partners" | "audit"
  >("sources");
  const [auditSearch, setAuditSearch] = useState("");

  useRealtimeSync([
    "notifications",
    "audit_logs",
    "partner_applications",
    "cases",
  ]);

  const [specialties, setSpecialties] = useState<any[]>(initialSpecialties);
  const [sources, setSources] = useState<any[]>(initialSources);
  const [auditLogs, setAuditLogs] = useState<any[]>(initialAuditLogs);
  const [partnerApps, setPartnerApps] = useState<any[]>(initialPartnerApps);

  const [showAddSpecialty, setShowAddSpecialty] = useState(false);
  const [specName, setSpecName] = useState("");
  const [specCategory, setSpecCategory] = useState("Cardiology");
  const [specDescription, setSpecDescription] = useState("");
  const [savingSpecialty, setSavingSpecialty] = useState(false);
  const [togglingSourceId, setTogglingSourceId] = useState<string | null>(null);

  const handleCreateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specName.trim() || savingSpecialty) return;
    setSavingSpecialty(true);
    try {
      const res = await fetch("/api/admin/specialty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: specName.trim(),
          category: specCategory.trim(),
          description: specDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create specialty");
      setSpecialties((prev) => [...prev, data.specialty]);
      setShowAddSpecialty(false);
      setSpecName("");
      setSpecDescription("");
    } catch (err: any) {
      setFeedback("Error creating specialty: " + err.message);
    } finally {
      setSavingSpecialty(false);
    }
  };

  const handleToggleSourceActive = async (source: any) => {
    if (togglingSourceId) return;
    setTogglingSourceId(source.id);
    const nextActive = !source.is_active;
    setSources((prev) =>
      prev.map((s) =>
        s.id === source.id ? { ...s, is_active: nextActive } : s,
      ),
    );
    try {
      const res = await fetch("/api/admin/source-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: source.id, isActive: nextActive }),
      });
      if (!res.ok) throw new Error("Failed to update source status");
    } catch (err: any) {
      setFeedback("Toggle error: " + err.message);
      setSources((prev) =>
        prev.map((s) =>
          s.id === source.id ? { ...s, is_active: source.is_active } : s,
        ),
      );
    } finally {
      setTogglingSourceId(null);
    }
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (!auditSearch) return true;
    const term = auditSearch.toLowerCase();
    return (
      log.action?.toLowerCase().includes(term) ||
      log.entity_type?.toLowerCase().includes(term)
    );
  });

  useEffect(() => setSpecialties(initialSpecialties), [initialSpecialties]);
  useEffect(() => setSources(initialSources), [initialSources]);
  useEffect(() => setAuditLogs(initialAuditLogs), [initialAuditLogs]);
  useEffect(() => setPartnerApps(initialPartnerApps), [initialPartnerApps]);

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
      {/* Dense KPI Telemetry Strip */}
      <div className="rounded-xl border border-slate-200/80 bg-white grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            Hospitals
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {hospitalCount}
          </div>
          <span className="text-sm font-semibold text-[#0B5C4C]">
            JCI &amp; NABH Registry
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            Specialists
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {doctorCount}
          </div>
          <span className="text-sm font-semibold text-[#0B5C4C]">
            Credentialed Roster
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            Packages
          </span>
          <div className="text-2xl font-medium text-[#0B5C4C] tabular-nums">
            {costCount}
          </div>
          <span className="text-sm text-slate-500">Fixed-Scope Estimates</span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            Clause 6.1 Queue
          </span>
          <div className="text-2xl font-medium text-[#D99B26] tabular-nums">
            {complianceCount}
          </div>
          <span className="text-sm text-[#9A6B11] font-medium">
            Superlative Audits
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            Active Cases
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {caseCount}
          </div>
          <span className="text-sm text-slate-500">10-Stage Live Funnel</span>
        </div>
      </div>

      {/* Tabbed Governance Navigation */}
      <div className="flex items-center gap-1.5 border-b border-slate-200/80 overflow-x-auto text-sm font-semibold">
        {[
          {
            key: "sources",
            label: `Data Source Registry (${sources.length})`,
            icon: Globe2,
          },
          {
            key: "taxonomy",
            label: `Specialties Taxonomy (${specialties.length})`,
            icon: Layers,
          },
          {
            key: "partners",
            label: `CCP Partner Applications (${partnerApps.length})`,
            icon: Users,
          },
          {
            key: "audit",
            label: `Immutable Audit Log (${auditLogs.length})`,
            icon: History,
          },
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

      {/* Tab 1: Data Source Registry */}
      {activeTab === "sources" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              Authoritative Data Sources (robots.txt Enforced)
            </span>
            <span className="text-slate-400">Tier 1 &amp; Tier 2</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Source</th>
                  <th className="p-3.5">Tier</th>
                  <th className="p-3.5">Base URL</th>
                  <th className="p-3.5">Cadence</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sources.map((src) => (
                  <tr key={src.id} className="hover:bg-[#FAFAF9]">
                    <td className="p-3.5 font-semibold text-[#0B1F3A]">
                      {src.source_name}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] px-2 py-0.5 text-sm font-medium">
                        {src.tier}
                      </span>
                    </td>
                    <td className="p-3.5 text-[#0B5C4C] font-mono text-sm">
                      {src.base_url}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      Every {src.scrape_frequency_hours}h
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        disabled={togglingSourceId === src.id}
                        onClick={() => handleToggleSourceActive(src)}
                        className={`px-2.5 py-1 rounded-lg font-semibold text-sm inline-flex items-center gap-1 border cursor-pointer ${
                          src.is_active
                            ? "bg-[#0B5C4C]/8 text-[#0B5C4C] border-[#0B5C4C]/25"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {src.is_active ? (
                          <ToggleRight strokeWidth={1.35} className="w-4 h-4" />
                        ) : (
                          <ToggleLeft strokeWidth={1.35} className="w-4 h-4" />
                        )}
                        <span>{src.is_active ? "Active" : "Paused"}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Specialties Taxonomy */}
      {activeTab === "taxonomy" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              Medical Specialties Taxonomy
            </span>
            <button
              type="button"
              onClick={() => setShowAddSpecialty(true)}
              className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-3 py-1.5 rounded-lg font-semibold text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span>Add Specialty</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Specialty</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Slug</th>
                  <th className="p-3.5">Clinical Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {specialties.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAFAF9]">
                    <td className="p-3.5 font-semibold text-[#0B1F3A]">
                      {s.name}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-semibold text-slate-600">
                        {s.category}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-sm text-slate-400">
                      /{s.slug}
                    </td>
                    <td className="p-3.5 text-slate-500 max-w-md truncate">
                      {s.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: CCP Partner Applications */}
      {activeTab === "partners" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              CCP &amp; Hospital Onboarding Applications
            </span>
            <span className="text-sm text-[#0B5C4C] font-semibold inline-flex items-center gap-1">
              <Building2 strokeWidth={1.35} className="w-3.5 h-3.5" />
              Live Registry Queue
            </span>
          </div>
          {partnerApps.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3.5">Organization</th>
                    <th className="p-3.5">Partner Type</th>
                    <th className="p-3.5">City / Country</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partnerApps.map((app) => (
                    <tr key={app.id} className="hover:bg-[#FAFAF9]">
                      <td className="p-3.5 font-semibold text-[#0B1F3A]">
                        {app.organization_name ||
                          app.applicant_name ||
                          "Partner Organization"}
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {app.partner_type || "Hospital / Mobility"}
                      </td>
                      <td className="p-3.5 text-slate-500">
                        {app.city || "Delhi NCR"}
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] px-2 py-0.5 text-sm font-semibold uppercase">
                          {app.status || "pending"}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-sm text-slate-400">
                        {new Date(app.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              No partner applications to display.
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Immutable Audit Log */}
      {activeTab === "audit" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <span className="font-medium text-[#0B1F3A]">
              Immutable Audit &amp; AI Action Log
            </span>
            <div className="relative w-full sm:w-64">
              <Search
                strokeWidth={1.35}
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2"
              />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter action or entity..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAF9] border border-slate-200/80 rounded-lg text-sm focus:border-[#0B5C4C] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Entity</th>
                  <th className="p-3.5">Metadata</th>
                  <th className="p-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAFAF9]">
                    <td className="p-3.5 font-mono font-medium text-[#0B1F3A] text-sm">
                      {log.action}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-md bg-slate-100 text-slate-700 px-2 py-0.5 text-sm font-semibold">
                        {log.entity_type}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-sm text-slate-500 max-w-md truncate">
                      {log.metadata
                        ? JSON.stringify(log.metadata)
                        : log.entity_id}
                    </td>
                    <td className="p-3.5 font-mono text-sm text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Specialty Modal */}
      {showAddSpecialty && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Add Clinical Specialty"
          onClose={() => setShowAddSpecialty(false)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-xl border border-slate-200/80 max-w-md w-full p-5  space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-medium text-sm text-[#0B1F3A]">
                Add Clinical Specialty
              </h3>
              <button
                onClick={() => setShowAddSpecialty(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSpecialty} className="space-y-3">
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Specialty Name
                </label>
                <input
                  type="text"
                  required
                  value={specName}
                  onChange={(e) => setSpecName(e.target.value)}
                  className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-sm focus:border-[#0B5C4C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Category
                </label>
                <input
                  type="text"
                  required
                  value={specCategory}
                  onChange={(e) => setSpecCategory(e.target.value)}
                  className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-sm focus:border-[#0B5C4C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Clinical Scope
                </label>
                <textarea
                  rows={3}
                  value={specDescription}
                  onChange={(e) => setSpecDescription(e.target.value)}
                  className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg p-2.5 text-sm focus:border-[#0B5C4C] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSpecialty(false)}
                  className="px-3.5 py-1.5 border border-slate-200/80 rounded-lg text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSpecialty}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-1.5 rounded-lg font-semibold"
                >
                  {savingSpecialty ? "Saving..." : "Save Specialty"}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
