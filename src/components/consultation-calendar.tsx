"use client";

import {waitingTimes} from "@/lib/arrival-estimates";
import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { useMemo, useState } from "react";
import Link from "@/components/workspace-link";
import { ChevronLeft, ChevronRight, Video, Calendar } from "@/components/ui-icons";
import {
  addDaysKey,
  dateKeyInZone,
  formatTimeInZone,
  groupAppointmentsByDay,
  monthGridFromKey,
  parseDateKey,
  timeMinutesInZone,
  weekDaysFromKey,
  type CalendarAppointment,
} from "@/lib/calendar-grid";
import { EditorialDialog } from "./editorial-dialog";
import { formatZonedTime } from "@/lib/geography";

import { useLanguage } from "@/context/language-context";

function statusClasses(state: string) {
  if (["scheduled", "confirmed"].includes(state))
    return "border-[#0B5C4C]/40 bg-[#eff7f3] text-[#0B5C4C]";
  if (state === "completed")
    return "border-slate-300 bg-slate-100 text-[#0B1F3A]";
  if (state === "awaiting_payment")
    return "border-amber-300 bg-amber-50 text-amber-900";
  if (state === "cancelled")
    return "border-slate-200 bg-slate-50 text-slate-400 line-through";
  return "border-[#0B1F3A]/30 bg-white text-[#0B1F3A]";
}

function statusLabel(state: string) {
  return (
    ({
      requested: "Needs scheduling",
      awaiting_payment: "awaiting payment",
      scheduled: "Confirmed",
      confirmed: "Confirmed",
      completed: "Completed",
      cancelled: "cancelled",
    } as Record<string, string>)[state] || state.replace(/_/g, " ")
  );
}

import {useEffect as useQueueEffect} from "react";
function useQueueClock(){
 const [clock,tick]=useState<number|null>(null);
 useQueueEffect(()=>{const refresh=()=>tick(Date.now());refresh();const timer=setInterval(refresh,60000);return()=>clearInterval(timer)},[]);
 return clock;
}
export function ConsultationCalendar({
  appointments,
  viewerZone,
  canManage,
  canComplete,
  onAttendance,
  onSchedule,
  onComplete,
  onCancel,
}: {
  appointments: CalendarAppointment[];
  viewerZone: string;
  canManage: (c: CalendarAppointment) => boolean;
  canComplete: (c: CalendarAppointment) => boolean;
  onAttendance?: (c: CalendarAppointment) => void;
  onSchedule: (c: CalendarAppointment) => void;
  onComplete: (c: CalendarAppointment) => void;
  onCancel: (c: CalendarAppointment) => void;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const todayKey = useMemo(() => dateKeyInZone(new Date(), viewerZone), [viewerZone]);
  const [view, setView] = useState<"month" | "week" | "day">("week");
  const [anchorKey, setAnchorKey] = useState(todayKey);
  const [selected, setSelected] = useState<CalendarAppointment | null>(null);

  const { byDay, unscheduled } = useMemo(
    () => groupAppointmentsByDay(appointments, viewerZone),
    [appointments, viewerZone],
  );
  const weekDays = useMemo(() => weekDaysFromKey(anchorKey), [anchorKey]);
  const monthCells = useMemo(() => monthGridFromKey(anchorKey), [anchorKey]);

  const { language, t } = useLanguage();
  const weekday = new Intl.DateTimeFormat(language, { weekday: "short", timeZone: "UTC" });
  const WEEKDAYS = weekDays.map(key => weekday.format(parseDateKey(key)));
  const slots = weekDays.flatMap(key => (byDay[key] || []).map(appt =>
    Math.floor(timeMinutesInZone(appt.starts_at || appt.confirmed_slot || "", viewerZone) / 60)
  )).filter(Number.isFinite);
  const firstHour = Math.min(7, ...slots);
  const HOURS = Array.from({ length: Math.max(21, ...slots) - firstHour + 1 }, (_, i) => firstHour + i);
  const clock=useQueueClock();
  const dayAppointments=byDay[anchorKey]||[];
  const queue=dayAppointments.filter(v=>!["completed","cancelled"].includes(v.workflow_state||v.status) && Number.isFinite(Date.parse(v.starts_at||v.confirmed_slot||"")));
  const cancelled=dayAppointments.filter(v=>(v.workflow_state||v.status)==="cancelled").length;
  const estimates=clock&&anchorKey===todayKey?waitingTimes(byDay[anchorKey]||[],clock):null;
  const heading = useMemo(() => {
    const dt = parseDateKey(anchorKey);
    if (view === "month") {
      return new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone: "UTC" }).format(dt);
    }
    if (view === "day") {
      return new Intl.DateTimeFormat(language, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(dt);
    }
    const first = parseDateKey(weekDays[0]);
    const last = parseDateKey(weekDays[6]);
    const fmt = new Intl.DateTimeFormat(language, { month: "short", day: "numeric", timeZone: "UTC" });
    return `${fmt.format(first)} – ${fmt.format(last)}, ${last.getUTCFullYear()}`;
  }, [anchorKey, view, weekDays, language]);

  function step(dir: -1 | 1) {
    if (view === "day") setAnchorKey((k) => addDaysKey(k, dir));
    else if (view === "week") setAnchorKey((k) => addDaysKey(k, dir * 7));
    else {
      const dt = parseDateKey(anchorKey);
      dt.setUTCDate(1);
      dt.setUTCMonth(dt.getUTCMonth() + dir);
      setAnchorKey(dt.toISOString().slice(0, 10));
    }
  }

  const eligibleToComplete = (c: CalendarAppointment) =>
    canComplete(c) &&
    ((c.status === "confirmed" && c.payment_status === "paid") ||
      (c.consult_type === "written_second_opinion" && c.status === "requested"));

  return (
    <div className="space-y-4">
      <details className="space-y-3 rounded-2xl border bg-white p-4 text-sm">
        <summary>{uiLabel("Appointment queue")} · {anchorKey} · {queue.length}</summary>
        <p>{uiLabel("Scheduled minutes")} · {dayAppointments.filter(v=>["completed","scheduled","confirmed","in_progress","checked_in","live"].includes(v.workflow_state||v.status)).reduce((n,v)=>n+(v.duration_minutes||30),0)} · {t(statusLabel("cancelled"))} · {cancelled}</p>
        {queue.sort((a,b)=>Date.parse(a.starts_at||a.confirmed_slot||"")-Date.parse(b.starts_at||b.confirmed_slot||"")).map((v,i)=><button key={v.id} onClick={()=>setSelected(v)} className="block w-full border-t py-2 text-start text-[#0B5C4C]">#{i+1} · {v.patient?.full_name||uiLabel("Consultation")} · {new Date(v.starts_at||v.confirmed_slot||"").toLocaleTimeString(language,{timeZone:viewerZone,hour:"2-digit",minute:"2-digit"})} · {t(statusLabel(v.workflow_state||v.status))}{estimates?.has(v.id)&&<span className="block text-xs text-[#475569]">{uiLabel("Estimated wait from this schedule")} · {estimates.get(v.id)} min</span>}</button>)}
      </details>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 bg-[#FAFAF9]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="mb-filter rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#0B1F3A] hover:border-[#0B5C4C]"
                onClick={() => setAnchorKey(todayKey)}
              >
                {t("Today")}
              </button>
              <button
                type="button"
                aria-label={t("Previous")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B1F3A] hover:border-[#0B5C4C]"
                onClick={() => step(-1)}
              >
                <ChevronLeft size={16} className="rtl:rotate-180" />
              </button>
              <button
                type="button"
                aria-label={t("Next")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B1F3A] hover:border-[#0B5C4C]"
                onClick={() => step(1)}
              >
                <ChevronRight size={16} className="rtl:rotate-180" />
              </button>
              <h2 className="ms-1 text-base font-medium text-[#0B1F3A]">{heading}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#475569] hidden sm:inline">{viewerZone}</span>
              <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs">
                {(["day", "week", "month"] as const).map((mode) => (
                  <button
                    key={mode} aria-pressed={view === mode}
                    type="button"
                    onClick={() => setView(mode)}
                    className={`mb-filter rounded-full px-3 py-1 capitalize transition ${
                      view === mode
                        ? "bg-[#0B5C4C] text-white font-medium"
                        : "text-[#475569] hover:text-[#0B1F3A]"
                    }`}
                  >
                    {t(mode === "month" ? "Month" : mode === "week" ? "Week" : "Day")}
                  </button>
                ))}
              </div>
            </div>
          </header>

          {view === "month" && (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-7 border-b border-slate-200 bg-white text-center text-[11px] font-medium text-[#475569]">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="py-2">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {monthCells.map((cell) => {
                    const dayItems = byDay[cell.key] || [];
                    const isToday = cell.key === todayKey;
                    return (
                      <div
                        key={cell.key}
                        className={`min-h-[96px] border-b border-e border-slate-100 p-1.5 ${
                          cell.inMonth ? "bg-white" : "bg-[#FAFAF9] text-slate-400"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setAnchorKey(cell.key);
                            setView("day");
                          }}
                          className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                            isToday
                              ? "bg-[#0B5C4C] text-white"
                              : cell.inMonth
                                ? "text-[#0B1F3A] hover:bg-slate-100"
                                : "text-slate-400"
                          }`}
                        >
                          {cell.day}
                        </button>
                        <div className="space-y-1">
                          {dayItems.slice(0, 3).map((appt) => {
                            const state = appt.workflow_state || appt.status;
                            const startIso = appt.starts_at || appt.confirmed_slot || "";
                            return (
                              <button
                                key={appt.id}
                                type="button"
                                onClick={() => setSelected(appt)}
                                className={`block w-full truncate rounded-md border px-1.5 py-0.5 text-start text-[11px] font-medium hover:opacity-90 ${statusClasses(state)}`}
                              >
                                {formatTimeInZone(startIso, viewerZone)}{" "}
                                {appt.patient?.full_name || "Consultation"}
                              </button>
                            );
                          })}
                          {dayItems.length > 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                setAnchorKey(cell.key);
                                setView("day");
                              }}
                              className="text-[11px] font-medium text-[#0B5C4C] hover:underline"
                            >
                              +{dayItems.length - 3} <UiCopy value="more"/>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {view === "week" && (
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-200 bg-white">
                  <div className="border-e border-slate-100" />
                  {weekDays.map((key, idx) => {
                    const isToday = key === todayKey;
                    const dayNum = parseDateKey(key).getUTCDate();
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setAnchorKey(key);
                          setView("day");
                        }}
                        className="flex flex-col items-center border-e border-slate-100 py-2 text-xs hover:bg-[#FAFAF9]"
                      >
                        <span className="text-[#475569]">{WEEKDAYS[idx]}</span>
                        <span
                          className={`mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full font-medium ${
                            isToday ? "bg-[#0B5C4C] text-white" : "text-[#0B1F3A]"
                          }`}
                        >
                          {dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-[56px_repeat(7,1fr)]">
                  <div className="border-e border-slate-100 bg-[#FAFAF9]">
                    {HOURS.map((h) => (
                      <div key={h} className="h-14 border-b border-slate-100 pe-1.5 pt-1 text-end text-[10px] text-[#475569]">
                        {`${String(h).padStart(2, "0")}:00`}
                      </div>
                    ))}
                  </div>
                  {weekDays.map((key) => {
                    const dayItems = byDay[key] || [];
                    return (
                      <div key={key} className="relative border-e border-slate-100">
                        {HOURS.map((h) => (
                          <div key={h} className="h-14 border-b border-slate-100" />
                        ))}
                        {dayItems.map((appt) => {
                          const startIso = appt.starts_at || appt.confirmed_slot || "";
                          const mins = timeMinutesInZone(startIso, viewerZone);
                          const topPx = Math.max(0, ((mins - firstHour * 60) / 60) * 56);
                          const heightPx = Math.max(28, ((appt.duration_minutes || 30) / 60) * 56);
                          const state = appt.workflow_state || appt.status;
                          if (topPx > HOURS.length * 56) return null;
                          return (
                            <button
                              key={appt.id}
                              type="button"
                              onClick={() => setSelected(appt)}
                              style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                              className={`absolute inset-x-0.5 z-10 overflow-hidden rounded-lg border px-1.5 py-1 text-start text-[11px] leading-tight shadow-sm hover:z-20 ${statusClasses(state)}`}
                            >
                              <div className="font-medium truncate">
                                {formatTimeInZone(startIso, viewerZone)}
                              </div>
                              <div className="truncate">
                                {appt.patient?.full_name || "Patient"}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {view === "day" && (
            <div className="divide-y divide-slate-100 p-4 space-y-2">
              {!(byDay[anchorKey] || []).length ? (
                <div className="py-10 text-center text-sm text-[#475569]">
                  <Calendar size={24} className="mx-auto mb-2 opacity-50" />
                  {t("No scheduled consultations on this day.")}
                </div>
              ) : (
                (byDay[anchorKey] || []).map((appt) => {
                  const startIso = appt.starts_at || appt.confirmed_slot || "";
                  const state = appt.workflow_state || appt.status;
                  return (
                    <article
                      key={appt.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${statusClasses(state)}`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium">
                          {formatTimeInZone(startIso, viewerZone)} · {appt.duration_minutes || 30} <UiCopy value="min ·"/> {t(statusLabel(state))}
                        </p>
                        <h3 className="text-sm font-medium text-[#0B1F3A]">
                          {appt.patient?.full_name || "Consultation"}
                        </h3>
                        <p className="text-xs text-[#475569]">
                          {appt.consult_type === "video_consult" ? t("Video consultation") : t("Written opinion")}
                          {appt.case?.case_number ? ` · ${appt.case.case_number}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {appt.status === "confirmed" && appt.payment_status === "paid" && appt.consult_type === "video_consult" && (
                          <Link href={`/consultations/${appt.id}/room`} className="editorial-button">
                            <Video size={14} /> <UiCopy value="Join room"/>
                          </Link>
                        )}
                        {eligibleToComplete(appt) && (
                          <button type="button" onClick={() => onComplete(appt)} className="editorial-button">
                            {t("Mark as completed")}
                          </button>
                        )}
                        <button type="button" onClick={() => setSelected(appt)} className="editorial-button-outline">
                          {t("Details")}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
          <div>
            <h3 className="text-sm font-medium text-[#0B1F3A]">
              {t("Unscheduled requests")} ({unscheduled.length})
            </h3>
            <p className="text-xs text-[#475569]">
              <UiCopy value="Confirm a time or complete written opinions."/>
            </p>
          </div>
          {!unscheduled.length ? (
            <p className="text-xs text-[#475569]">{t("All requests have a scheduled slot.")}</p>
          ) : (
            <ul className="space-y-2">
              {unscheduled.slice(0, 20).map((appt) => {
                const state = appt.workflow_state || appt.status;
                return (
                  <li key={appt.id} className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 text-xs space-y-2">
                    <div>
                      <p className="font-medium text-[#0B1F3A]">
                        {appt.patient?.full_name || "Patient request"}
                      </p>
                      <p className="text-[#475569]">
                        {appt.consult_type === "video_consult" ? t("Video consultation") : t("Written opinion")} · {t(statusLabel(state))}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {canManage(appt) && appt.consult_type === "video_consult" && !["completed", "cancelled"].includes(appt.status) && (
                        <button
                          type="button"
                          onClick={() => onSchedule(appt)}
                          className="editorial-button"
                        >
                          {t("Confirm a time")}
                        </button>
                      )}
                      {eligibleToComplete(appt) && (
                        <button
                          type="button"
                          onClick={() => onComplete(appt)}
                          className="editorial-button"
                        >
                          {t("Mark as completed")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelected(appt)}
                        className="editorial-button-outline"
                      >
                        {t("Open appointment")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>

      <EditorialDialog
        open={!!selected}
        title={selected?.patient?.full_name || t("Appointment overview")}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClasses(selected.workflow_state || selected.status)}`}>
                {t(statusLabel(selected.workflow_state || selected.status))}
              </span>
              <span className="text-xs text-[#475569]">
                {selected.consult_type === "video_consult" ? t("Video consultation") : t("Written opinion")}
              </span>
              <span className="text-xs text-[#475569]">
                · {selected.payment_status === "paid" ? uiLabel("Paid") : selected.payment_status === "refunded" ? "Refunded" : "Unpaid"}
              </span>
            </div>
            {(selected.starts_at || selected.confirmed_slot) && (
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 text-xs space-y-1">
                <p><strong><UiCopy value="Your time ("/>{viewerZone}):</strong> {formatZonedTime(selected.starts_at || selected.confirmed_slot || "", viewerZone)}</p>
                <p><strong><UiCopy value="Patient time ("/>{selected.patient?.timezone || "UTC"}):</strong> {formatZonedTime(selected.starts_at || selected.confirmed_slot || "", selected.patient?.timezone || "UTC")}</p>
              </div>
            )}
            {selected.patient_questions && (
              <p className="text-xs text-[#475569] whitespace-pre-wrap">
                {selected.patient_questions.slice(0, 600)}
              </p>
            )}
            {selected.status === "confirmed" && selected.payment_status !== "paid" && selected.consult_type === "video_consult" && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <UiCopy value="Patient payment has not been verified yet. Marking completed requires a paid, confirmed video consultation."/>
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {selected.status === "confirmed" && selected.payment_status === "paid" && selected.consult_type === "video_consult" && (
                <>
                  <Link href={`/consultations/${selected.id}/room`} className="editorial-button">
                    <Video size={16} /> {t("Open video room")}
                  </Link>
                  {onAttendance && canComplete(selected) && (
                    <button type="button" className="editorial-button-outline" onClick={() => {
                      setSelected(null);
                      onAttendance(selected);
                    }}>{t("Attendance")}</button>
                  )}
                  <a href={`/api/consultations/calendar?id=${selected.id}`} className="editorial-button-outline">
                    {t("Download .ics")}
                  </a>
                </>
              )}
              {eligibleToComplete(selected) && (
                <button
                  type="button"
                  className="editorial-button"
                  onClick={() => {
                    const target = selected;
                    setSelected(null);
                    onComplete(target);
                  }}
                >
                  {t("Mark as completed")}
                </button>
              )}
              {canManage(selected) && selected.consult_type === "video_consult" && !["completed", "cancelled"].includes(selected.status) && (
                <button
                  type="button"
                  className="editorial-button-outline"
                  onClick={() => {
                    const target = selected;
                    setSelected(null);
                    onSchedule(target);
                  }}
                >
                  {selected.starts_at ? uiLabel("Reschedule") : uiLabel("Confirm a time")}
                </button>
              )}
              <Link href={`/consultations/${selected.id}`} className="editorial-button-outline">
                {t("Details")}
              </Link>
              {canManage(selected) && !["completed", "cancelled"].includes(selected.status) && (
                <button
                  type="button"
                  className="editorial-button-outline consultation-cancel-button"
                  onClick={() => {
                    const target = selected;
                    setSelected(null);
                    onCancel(target);
                  }}
                >
                  {t("Cancel")}
                </button>
              )}
            </div>
          </div>
        )}
      </EditorialDialog>
    </div>
  );
}
