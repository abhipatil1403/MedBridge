"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useState } from "react";
import { EditorialDialog } from "@/components/editorial-dialog";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { responseJson } from "@/lib/http-response";
import { PriceDisplay } from "@/components/price-display";
import {
  formatZonedTime,
  localDateToUtc,
  utcToLocalInput,
} from "@/lib/geography";
import { TimezoneSelect } from "@/components/country-fields";

type Task = {
  id: string;
  case_id: string;
  partner_id: string | null;
  task_type: string;
  patient_display_name: string;
  city: string;
  language_required: string | null;
  scheduled_at: string | null;
  flight_number?: string | null;
  terminal?: string | null;
  hotel?: string | null;
  pickup_or_venue_details?: string | null;
  payout_amount_usd: number | null;
  status: string;
};
type Partner = { id: string; full_name: string; is_active: boolean };
export function PartnerClient({
  initialTasks,
  canManage = false,
  partners = [],
  bookedCases = [],
  timezone,
}: {
  initialTasks: Task[];
  canManage?: boolean;
  partners?: Partner[];
  bookedCases?: { id: string; case_number: string }[];
  timezone?: string | null;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [zone, setZone] = useState(timezone || "Asia/Kolkata");
  const [tasks, setTasks] = useState(initialTasks),
    [filter, setFilter] = useState("all"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState<string | null>(null),
    [editing, setEditing] = useState<Task | null>(null),
    [caseId, setCaseId] = useState("");
  const [draft, setDraft] = useState({
    partnerId: "",
    scheduledAt: "",
    flightNumber: "",
    terminal: "",
    hotel: "",
    instructions: "",
    payoutUsd: "",
  });
  useEffect(() => setTasks(initialTasks), [initialTasks]);
  useRealtimeSync(["logistics_tasks"]);
  const shown = tasks.filter((t) => {
    if (filter === "all") return true;
    if (filter === "unassigned") return !t.partner_id;
    if (filter === "assigned") return !!t.partner_id && t.status === "assigned";
    return t.status === filter;
  });
  const partnerName = (id: string | null) =>
    partners.find((p) => p.id === id)?.full_name ||
    (id ? "Assigned partner" : "Unassigned");
  function edit(t: Task) {
    setError("");
    setEditing(t);
    const d = t.scheduled_at ? new Date(t.scheduled_at) : null;
    setDraft({
      partnerId: t.partner_id || "",
      scheduledAt: d ? utcToLocalInput(d.toISOString(), zone) : "",
      flightNumber: t.flight_number || "",
      terminal: t.terminal || "",
      hotel: t.hotel || "",
      instructions: t.pickup_or_venue_details || "",
      payoutUsd: t.payout_amount_usd == null ? "" : String(t.payout_amount_usd),
    });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || busy) return;
    setBusy(editing.id);
    setError("");
    try {
      const data = await responseJson(
        await fetch("/api/transport/assignment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...draft,
            taskId: editing.id,
            scheduledAt: draft.scheduledAt
              ? localDateToUtc(draft.scheduledAt, zone)
              : null,
          }),
        }),
      );
      setTasks((old) =>
        old.map((t) => (t.id === editing.id ? { ...t, ...data.task } : t)),
      );
      setEditing(null);
      setNotice(
        data.task.partner_id
          ? "Assignment saved and the partner notified."
          : "Task saved without an assigned partner.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save assignment.");
    } finally {
      setBusy(null);
    }
  }
  async function update(t: Task, status: string) {
    if (busy) return;
    setBusy(t.id);
    setError("");
    try {
      const data = await responseJson(
        await fetch("/api/partner/task-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: t.id, status }),
        }),
      );
      setTasks((old) =>
        old.map((x) => (x.id === t.id ? { ...x, ...data.task } : x)),
      );
      setNotice("Assignment updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update assignment.");
    } finally {
      setBusy(null);
    }
  }
  async function prepare() {
    if (!caseId || busy) return;
    setBusy("prepare");
    setError("");
    try {
      const data = await responseJson(
        await fetch("/api/cases/dispatch-logistics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ caseId }),
        }),
      );
      setTasks((old) => [
        ...old.filter((t) => !data.tasks.some((x: Task) => x.id === t.id)),
        ...data.tasks,
      ]);
      setNotice(
        "Travel tasks are ready. Choose a partner and confirm the schedule.",
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not prepare travel tasks.",
      );
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-7">
      {error && !editing && (
        <FeedbackMessage
          role="alert"
          className="rounded-lg bg-rose-50 p-4 text-rose-700"
        >
          {error}
        </FeedbackMessage>
      )}
      {notice && (
        <FeedbackMessage role="status" className="text-sm text-[#0B5C4C]">
          {notice}
        </FeedbackMessage>
      )}
      <div className="workspace-stats">
        <div>
          <p>{canManage ? uiLabel("Needs assignment") : uiLabel("Assigned")}</p>
          <strong>
            {
              tasks.filter((t) =>
                canManage ? !t.partner_id : t.status === "assigned",
              ).length
            }
          </strong>
        </div>
        <div>
          <p><UiCopy value="En route"/></p>
          <strong>{tasks.filter((t) => t.status === "en_route").length}</strong>
        </div>
        <div>
          <p><UiCopy value="Completed"/></p>
          <strong>
            {tasks.filter((t) => t.status === "completed").length}
          </strong>
        </div>
        <div>
          <p><UiCopy value="Delayed"/></p>
          <strong>{tasks.filter((t) => t.status === "delayed").length}</strong>
        </div>
      </div>
      {canManage && (
        <section className="portal-panel rounded-xl border border-slate-200 p-5">
          <h2 className="text-lg font-medium mb-2"><UiCopy value="Plan travel support"/></h2>
          <p className="text-sm text-slate-500 mb-4">
            <UiCopy value="Prepare tasks for a confirmed booking, then assign a ground partner."/>
          </p>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label={uiLabel("Booking for travel support")}
              className="editorial-field flex-1 min-w-[220px]"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
            >
              <option value="">Choose a confirmed booking</option>
              {bookedCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.case_number}
                </option>
              ))}
            </select>
            <button
              className="editorial-button"
              disabled={!caseId || !!busy}
              onClick={prepare}
            >
              {busy === "prepare" ? uiLabel("Preparing…") : uiLabel("Prepare travel tasks")}
            </button>
          </div>
        </section>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-medium">
          {canManage ? uiLabel("All travel assignments") : uiLabel("My assignments")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            "all",
            ...(canManage ? ["unassigned"] : []),
            "assigned",
            "en_route",
            "completed",
            "delayed",
          ].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3 py-2 text-sm capitalize ${filter === f ? "bg-[#e8f1ec] border-[#cddfd4] text-[#0B5C4C]" : "border-slate-200 text-slate-600"}`}
            >
              {f.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      </div>
      {!shown.length ? (
        <div className="workspace-empty">
          <h3>
            {tasks.length
              ? uiLabel("No assignments match this filter.")
              : uiLabel("No assignments yet")}
          </h3>
          <p className="mt-2 text-sm">
            {canManage
              ? uiLabel("Use a confirmed booking to prepare a travel task and assign an active partner.")
              : uiLabel("Your care team will add scheduled transfers and interpreter appointments here.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {shown.map((t) => (
            <article
              key={t.id}
              className="portal-panel rounded-xl border border-slate-200 p-6 space-y-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">
                    {t.task_type.replaceAll("_", " ")}
                  </p>
                  <h3>{t.patient_display_name}</h3>
                </div>
                <span className="text-sm text-[#0B5C4C]">
                  {!t.partner_id
                    ? uiLabel("Needs assignment")
                    : t.status.replaceAll("_", " ")}
                </span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <dt className="text-slate-500"><UiCopy value="Schedule"/></dt>
                  <dd className="mt-1">
                    {t.scheduled_at
                      ? formatZonedTime(t.scheduled_at, zone)
                      : uiLabel("To be scheduled")}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Location & language</dt>
                  <dd className="mt-1">
                    {t.city} · {t.language_required || "Not specified"}
                  </dd>
                </div>
                {canManage && (
                  <div>
                    <dt className="text-slate-500"><UiCopy value="Ground partner"/></dt>
                    <dd className="mt-1">{partnerName(t.partner_id)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500"><UiCopy value="Payout"/></dt>
                  <dd className="mt-1">
                    {t.payout_amount_usd == null ? (
                      "To be confirmed"
                    ) : (
                      <PriceDisplay amount={t.payout_amount_usd} />
                    )}
                  </dd>
                </div>
              </dl>
              <div className="border-t border-slate-100 pt-4 text-sm">
                <p>
                  <UiCopy value="Flight:"/> {t.flight_number || "Not provided"} <UiCopy value="· Terminal:"/>{" "}
                  {t.terminal || "Not provided"}
                </p>
                <p className="mt-2">
                  <UiCopy value="Stay / drop-off:"/> {t.hotel || "Not provided"}
                </p>
                {t.pickup_or_venue_details && (
                  <p className="mt-3 text-slate-600 whitespace-pre-wrap">
                    {t.pickup_or_venue_details}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                {canManage ? (
                  t.status !== "completed" && (
                    <button
                      className="editorial-button"
                      onClick={() => edit(t)}
                    >
                      <UiCopy value="Manage assignment"/>
                    </button>
                  )
                ) : (
                  <>
                    {t.status !== "completed" && t.status !== "en_route" && (
                      <button
                        className="editorial-button"
                        disabled={!!busy || !t.scheduled_at}
                        onClick={() => update(t, "en_route")}
                      >
                        {busy === t.id ? uiLabel("Saving…") : uiLabel("Start journey")}
                      </button>
                    )}
                    {["en_route", "delayed"].includes(t.status) && (
                      <button
                        className="editorial-button"
                        disabled={!!busy}
                        onClick={() => update(t, "completed")}
                      >
                        {busy === t.id ? uiLabel("Saving…") : uiLabel("Mark completed")}
                      </button>
                    )}
                    {["assigned", "en_route"].includes(t.status) && (
                      <button
                        className="rounded-full border border-slate-200 px-4 py-2 text-sm"
                        disabled={!!busy}
                        onClick={() => update(t, "delayed")}
                      >
                        <UiCopy value="Report delay"/>
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <EditorialDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Manage travel assignment"
        busy={!!busy}
      >
        <form onSubmit={save} className="space-y-4">
          {error && (
            <FeedbackMessage
              role="alert"
              className="text-rose-700 text-sm"
            >
              {error}
            </FeedbackMessage>
          )}
          <label className="block text-sm">
            <UiCopy value="Ground partner"/>
            <select
              className="editorial-field mt-2"
              value={draft.partnerId}
              onChange={(e) =>
                setDraft({ ...draft, partnerId: e.target.value })
              }
            >
              <option value="">Unassigned</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id} disabled={!p.is_active}>
                  {p.full_name}
                  {!p.is_active ? " (inactive)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <UiCopy value="Scheduled time"/>
            <input
              className="editorial-field mt-2"
              type="datetime-local"
              required={!!draft.partnerId}
              value={draft.scheduledAt}
              onChange={(e) =>
                setDraft({ ...draft, scheduledAt: e.target.value })
              }
            />
          </label>
          <div className="space-y-2 text-sm">
            <UiCopy value="Scheduling timezone"/>
            <TimezoneSelect value={zone} onChange={setZone} />
          </div>
          {draft.scheduledAt && (
            <p className="text-xs leading-6 text-slate-500">
              {(() => {
                try {
                  return (
                    "India time: " +
                    formatZonedTime(
                      localDateToUtc(draft.scheduledAt, zone),
                      "Asia/Kolkata",
                    )
                  );
                } catch (e) {
                  return (e as Error).message;
                }
              })()}
            </p>
          )}
          {[
            ["flightNumber", "Flight number"],
            ["terminal", "Terminal"],
            ["hotel", "Stay or drop-off"],
            ["payoutUsd", "Agreed payout (USD)"],
          ].map(([key, label]) => (
            <label key={key} className="block text-sm">
              {label}
              <input
                className="editorial-field mt-2"
                type={key === "payoutUsd" ? "number" : "text"}
                min={key === "payoutUsd" ? 0 : undefined}
                step={key === "payoutUsd" ? "0.01" : undefined}
                value={draft[key as keyof typeof draft]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="block text-sm">
            <UiCopy value="Pickup instructions"/>
            <textarea
              className="editorial-field mt-2"
              rows={3}
              value={draft.instructions}
              onChange={(e) =>
                setDraft({ ...draft, instructions: e.target.value })
              }
            />
          </label>
          <button className="editorial-button" disabled={!!busy}>
            {busy ? uiLabel("Saving…") : uiLabel("Save assignment")}
          </button>
        </form>
      </EditorialDialog>
    </div>
  );
}
