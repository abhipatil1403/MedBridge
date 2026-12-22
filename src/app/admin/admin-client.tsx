"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { confirmAction } from "@/components/confirmation-provider";
import { FeedbackMessage } from "@/components/feedback";
import { Toggle } from "@/components/toggle";
import { notify } from "@/components/feedback";
import { AdminOverview } from "@/components/admin-overview";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useWorkspaceTab } from "@/hooks/use-workspace-tab";
import { useState, useEffect } from "react";
import {
  Globe2,
  ShieldCheck,
  Search,
  Layers,
  History,
  Plus,
  Building2,
  Users,
  X,
} from "@/components/ui-icons";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";

export function AdminClient({
  overview,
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
  overview: any;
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
  const {t:uiLabel}=useInterfaceLanguage();
  const [feedback, setFeedback] = useState("");
  const [reviewingApplication, setReviewingApplication] = useState<
    string | null
  >(null);
  const [activeTab, setActiveTab] = useWorkspaceTab(
    ["overview", "sources", "taxonomy", "partners", "audit"] as const,
    "overview",
  );
  const [auditSearch, setAuditSearch] = useState("");
  const [applicationType, setApplicationType] = useState("");
  const [applicationStatus, setApplicationStatus] = useState("");
  const [applicationSort, setApplicationSort] = useState("newest");
  const [applicationId, setApplicationId] = useState<string | null>(null);

  useRealtimeSync([
    "notifications",
    "audit_logs",
    "partner_applications",
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "logistics_tasks",
    "compliance_reviews",
    "doctors",
    "hospitals",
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
      notify("Specialty created.", "success");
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
      notify(
        nextActive ? "Data source activated." : "Data source paused.",
        "success",
      );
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

  async function decideApplication(
    applicationId: string,
    status: "approved" | "rejected",
  ) {
    if (reviewingApplication) return;
    if (
      status === "rejected" &&
      !(await confirmAction({
        title: "Reject this partner application?",
        message:
          "This application will be rejected and the applicant will be notified. Verify the application and your review before proceeding.",
        label: "Reject application",
      }))
    )
      return;
    setReviewingApplication(applicationId);
    setFeedback("");
    try {
      const r = await fetch("/api/admin/application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || "Decision was not saved.");
      setPartnerApps((old) =>
        old.map((a) => (a.id === applicationId ? data.application : a)),
      );
      setFeedback(
        "Application decision saved. An approved application still needs an active partner account before assignments can be made.",
      );
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Decision was not saved.");
    } finally {
      setReviewingApplication(null);
    }
  }
  const selectedApplication = partnerApps.find((a) => a.id === applicationId);
  const filteredApplications = partnerApps
    .filter(
      (a) =>
        (!applicationType || a.partner_type === applicationType) &&
        (!applicationStatus || a.status === applicationStatus),
    )
    .sort((a, b) =>
      applicationSort === "type"
        ? a.partner_type.localeCompare(b.partner_type) ||
          b.created_at.localeCompare(a.created_at)
        : applicationSort === "oldest"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at),
    );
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
        <FeedbackMessage
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[150] mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          {feedback}
        </FeedbackMessage>
      )}
      {/* Dense KPI Telemetry Strip */}
      <div className="admin-summary-grid rounded-xl border border-slate-200/80 bg-white grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            <UiCopy value="Hospitals"/>
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {hospitalCount}
          </div>
          <span className="text-sm font-semibold text-[#0B5C4C]">
            <UiCopy value="Hospital directory"/>
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            <UiCopy value="Specialists"/>
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {doctorCount}
          </div>
          <span className="text-sm font-semibold text-[#0B5C4C]">
            <UiCopy value="Specialist directory"/>
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            <UiCopy value="Packages"/>
          </span>
          <div className="text-2xl font-medium text-[#0B5C4C] tabular-nums">
            {costCount}
          </div>
          <span className="text-sm text-slate-500"><UiCopy value="Treatment estimates"/></span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            <UiCopy value="Profile reviews"/>
          </span>
          <div className="text-2xl font-medium text-[#D99B26] tabular-nums">
            {complianceCount}
          </div>
          <span className="text-sm text-[#9A6B11] font-medium">
            <UiCopy value="Content decisions"/>
          </span>
        </div>
        <div className="p-4 space-y-0.5">
          <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
            <UiCopy value="Cases"/>
          </span>
          <div className="text-2xl font-medium text-[#0B1F3A] tabular-nums">
            {caseCount}
          </div>
          <span className="text-sm text-slate-500"><UiCopy value="Care requests"/></span>
        </div>
      </div>

      {/* Tabbed Governance Navigation */}
      <div className="workspace-tabs">
        {[
          { key: "overview", label: "Overview", icon: Building2 },
          {
            key: "sources",
            label: `Data sources (${sources.length})`,
            icon: Globe2,
          },
          {
            key: "taxonomy",
            label: `Specialties (${specialties.length})`,
            icon: Layers,
          },
          {
            key: "partners",
            label: `Partner applications (${partnerApps.length})`,
            icon: Users,
          },
          {
            key: "audit",
            label: `Activity log (${auditLogs.length})`,
            icon: History,
          },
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

      {activeTab === "overview" && <AdminOverview data={overview} />}
      {/* Tab 1: Data sources */}
      {activeTab === "sources" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              <UiCopy value="Directory sources"/>
            </span>
            <span className="text-slate-400">Tier 1 &amp; Tier 2</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5"><UiCopy value="Source"/></th>
                  <th className="p-3.5"><UiCopy value="Tier"/></th>
                  <th className="p-3.5"><UiCopy value="Base URL"/></th>
                  <th className="p-3.5"><UiCopy value="Update schedule"/></th>
                  <th className="p-3.5"><UiCopy value="Status"/></th>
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
                    <td className="p-3.5 text-[#0B5C4C] font-mono text-sm break-all max-w-sm">
                      {src.base_url}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      <UiCopy value="Every"/> {src.scrape_frequency_hours}h
                    </td>
                    <td className="p-3.5">
                      <Toggle
                        checked={!!src.is_active}
                        disabled={togglingSourceId === src.id}
                        onChange={() => handleToggleSourceActive(src)}
                        label={`Enable ${src.name}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Specialties */}
      {activeTab === "taxonomy" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              <UiCopy value="Medical Specialties"/>
            </span>
            <button
              type="button"
              onClick={() => setShowAddSpecialty(true)}
              className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-3 py-1.5 rounded-lg font-semibold text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span><UiCopy value="Add Specialty"/></span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5"><UiCopy value="Specialty"/></th>
                  <th className="p-3.5"><UiCopy value="Category"/></th>
                  <th className="p-3.5"><UiCopy value="Slug"/></th>
                  <th className="p-3.5"><UiCopy value="Clinical Scope"/></th>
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

      {/* Tab 3: Partner applications */}
      {activeTab === "partners" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0B1F3A]">
              <UiCopy value="Partner applications"/>
            </span>
            <span className="text-sm text-[#0B5C4C] font-semibold inline-flex items-center gap-1">
              <Building2 strokeWidth={1.35} className="w-3.5 h-3.5" />
              <UiCopy value="Applications awaiting a decision"/>
            </span>
          </div>
          <div className="grid gap-4 border-b border-slate-200 p-4 sm:grid-cols-3">
            <label className="text-sm">
              <UiCopy value="Partner type"/>
              <select
                className="editorial-field mt-2"
                value={applicationType}
                onChange={(e) => setApplicationType(e.target.value)}
              >
                <option value="">All partner types</option>
                {[...new Set(partnerApps.map((a) => a.partner_type))]
                  .sort()
                  .map((type) => (
                    <option key={type}>{type}</option>
                  ))}
              </select>
            </label>
            <label className="text-sm">
              <UiCopy value="Status"/>
              <select
                className="editorial-field mt-2"
                value={applicationStatus}
                onChange={(e) => setApplicationStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {["pending", "approved", "rejected"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <UiCopy value="Sort by"/>
              <select
                className="editorial-field mt-2"
                value={applicationSort}
                onChange={(e) => setApplicationSort(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="type">Partner type</option>
              </select>
            </label>
          </div>
          {filteredApplications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3.5"><UiCopy value="Organization"/></th>
                    <th className="p-3.5"><UiCopy value="Partner Type"/></th>
                    <th className="p-3.5"><UiCopy value="City / Country"/></th>
                    <th className="p-3.5"><UiCopy value="Status"/></th>
                    <th className="p-3.5"><UiCopy value="Submitted"/></th>
                    <th className="p-3.5"><UiCopy value="Decision"/></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-[#FAFAF9]">
                      <td className="p-3.5 font-semibold text-[#0B1F3A]">
                        <button
                          className="text-left text-[#0B5C4C] underline underline-offset-4"
                          onClick={() => setApplicationId(app.id)}
                        >
                          {app.organization_name || app.applicant_name}
                        </button>
                        <span className="mt-1 block text-xs font-normal text-slate-500">
                          {app.applicant_name}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {app.partner_type || "Hospital / Mobility"}
                      </td>
                      <td className="p-3.5 text-slate-500">
                        {[app.city, app.country].filter(Boolean).join(", ")}
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] px-2 py-0.5 text-sm font-semibold uppercase">
                          {app.status || "pending"}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-sm text-slate-400">
                        {new Date(app.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3.5">
                        {app.status === "pending" ? (
                          <div className="flex gap-2">
                            <button
                              disabled={!!reviewingApplication}
                              className="text-[#0B5C4C] underline"
                              onClick={() =>
                                decideApplication(app.id, "approved")
                              }
                            >
                              <UiCopy value="Approve"/>
                            </button>
                            <button
                              disabled={!!reviewingApplication}
                              className="text-rose-700 underline"
                              onClick={() =>
                                decideApplication(app.id, "rejected")
                              }
                            >
                              <UiCopy value="Reject"/>
                            </button>
                          </div>
                        ) : (
                          "Decision recorded"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              <UiCopy value="No partner applications to display."/>
            </div>
          )}
        </div>
      )}

      <EditorialDialog
        open={!!selectedApplication}
        onClose={() => setApplicationId(null)}
        title="Partner application"
        busy={!!reviewingApplication}
      >
        {selectedApplication && (
          <div className="space-y-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                ["Organization", selectedApplication.organization_name],
                ["Applicant", selectedApplication.applicant_name],
                ["Partner type", selectedApplication.partner_type],
                ["Email", selectedApplication.email],
                ["Phone", selectedApplication.phone],
                [
                  "Location",
                  [selectedApplication.city, selectedApplication.country]
                    .filter(Boolean)
                    .join(", "),
                ],
                ["Status", selectedApplication.status],
                [
                  "Submitted",
                  new Date(selectedApplication.created_at).toLocaleString(),
                ],
                [
                  "Consent recorded",
                  selectedApplication.consent_at
                    ? new Date(selectedApplication.consent_at).toLocaleString()
                    : "Not recorded",
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 break-words text-sm text-[#0B1F3A]">
                    {value || "Not provided"}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-sm font-medium">
                Services & application details
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                {selectedApplication.services}
              </p>
            </div>
            {selectedApplication.status === "pending" && (
              <div className="flex gap-4">
                <button
                  disabled={!!reviewingApplication}
                  className="editorial-button"
                  onClick={() =>
                    decideApplication(selectedApplication.id, "approved")
                  }
                >
                  <UiCopy value="Approve application"/>
                </button>
                <button
                  disabled={!!reviewingApplication}
                  className="text-sm text-rose-700 underline"
                  onClick={() =>
                    decideApplication(selectedApplication.id, "rejected")
                  }
                >
                  <UiCopy value="Reject application"/>
                </button>
              </div>
            )}
            <p className="text-xs leading-6 text-slate-500">
              <UiCopy value="Approval records a review decision. It does not create login credentials or publish a hospital automatically."/>
            </p>
          </div>
        )}
      </EditorialDialog>
      {/* Tab 4: Activity log */}
      {activeTab === "audit" && (
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <span className="font-medium text-[#0B1F3A]"><UiCopy value="Activity log"/></span>
            <div className="relative w-full sm:w-64">
              <Search
                strokeWidth={1.35}
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2"
              />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder={uiLabel("Filter action or entity...")}
                className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAF9] border border-slate-200/80 rounded-lg text-sm focus:border-[#0B5C4C] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAF9] border-b border-slate-200/80 text-sm font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5"><UiCopy value="Action"/></th>
                  <th className="p-3.5"><UiCopy value="Entity"/></th>
                  <th className="p-3.5"><UiCopy value="Metadata"/></th>
                  <th className="p-3.5"><UiCopy value="Timestamp"/></th>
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
                <UiCopy value="Add Clinical Specialty"/>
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
                  <UiCopy value="Specialty Name"/>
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
                  <UiCopy value="Category"/>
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
                  <UiCopy value="Clinical Scope"/>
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
                  <UiCopy value="Cancel"/>
                </button>
                <button
                  type="submit"
                  disabled={savingSpecialty}
                  className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-4 py-1.5 rounded-lg font-semibold"
                >
                  {savingSpecialty ? uiLabel("Saving...") : uiLabel("Save Specialty")}
                </button>
              </div>
            </form>
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
