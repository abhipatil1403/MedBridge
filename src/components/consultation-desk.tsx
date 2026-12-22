"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { ConsultationFollowthrough } from "./consultation-followthrough";
import { useEffect, useState, useCallback } from "react";
import Link from "@/components/workspace-link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Video,
  CreditCard,
  Clock,
  UserRound,
  Mail,
  Phone,
  FileText,
  Search,
} from "@/components/ui-icons";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { useLanguage } from "@/context/language-context";
import { useCurrency } from "@/context/currency-context";
import { PriceDisplay } from "./price-display";
import { EditorialDialog } from "./editorial-dialog";
import { ConsultBookingModal } from "./consult-booking-modal";
import { ConsultationCalendar } from "./consultation-calendar";
import { DocumentPreviews } from "./document-previews";
import { OpinionBriefView } from "./opinion-brief-view";
import { parseOpinionBrief } from "@/lib/second-opinion";
import {
  browserTimezone,
  formatZonedTime,
  localDateToUtc,
  utcToLocalInput,
} from "@/lib/geography";
import { TimezoneSelect } from "./country-fields";
import {
  mayManageConsultation,
  mayCompleteConsultation,
  roomWindow,
} from "@/lib/consultation-client-policy";
let checkoutPromise: Promise<void> | null = null;
function loadCheckout() {
  if ((window as any).Razorpay) return Promise.resolve();
  return (checkoutPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => {
      checkoutPromise = null;
      reject(Error("Checkout could not load. Please try again."));
    };
    document.head.appendChild(s);
  }));
}
const dateTime = (value: string, zone = "UTC") =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleString("en", {
        timeZone: zone,
        dateStyle: "medium",
        timeStyle: "short",
      })
    : value || "Not confirmed";
export function ConsultationDesk({
  initialAppointments,
  actor,
  detail = false,
  bookingDoctor,
  bookingType = "video",
  caseId,
}: {
  initialAppointments: any[];
  actor: any;
  detail?: boolean;
  bookingDoctor?: any;
  bookingType?: "video" | "written_opinion";
  caseId?: string;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const { t } = useLanguage(),
    router = useRouter();
  const [items, setItems] = useState(initialAppointments),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [schedule, setSchedule] = useState<any>(null),
    [start, setStart] = useState(""),
    [notes, setNotes] = useState(""),
    [completing, setCompleting] = useState<any>(null),
    [cancel, setCancel] = useState<any>(null),
    [booking, setBooking] = useState(!!bookingDoctor),
    [accounts, setAccounts] = useState<any>(null),
    [linkDoc, setLinkDoc] = useState(""),
    [linkAccount, setLinkAccount] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [mailNotice, setMailNotice] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"list" | "calendar">(!detail && actor.role === "doctor" ? "calendar" : "list");
  const [attendanceNotice, setAttendanceNotice] = useState("");
  const filtered = items.filter((c) => {
    const state = c.workflow_state || c.status;
    return (
      (statusFilter === "all" || state === statusFilter) &&
      [
        c.patient?.full_name,
        c.patient?.email,
        c.doctor?.full_name,
        c.case?.case_number,
        c.patient_questions,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const statusLabel = (state: string) =>
    ({
      requested: "Needs scheduling",
      awaiting_payment: "Awaiting payment",
      scheduled: "Confirmed",
      confirmed: "Confirmed",
      completed: "Completed",
      cancelled: "Cancelled",
    })[state] || state.replace(/_/g, " ");
  const [viewerZone, setViewerZone] = useState("UTC");
  const [scheduleZone, setScheduleZone] = useState("Asia/Kolkata");
  const { selectedCurrency } = useCurrency();
  const [paymentReview, setPaymentReview] = useState<any>(null);
  useEffect(
    () => setViewerZone(actor.timezone || browserTimezone()),
    [actor.timezone],
  );
  const displayDate = (value: string) => dateTime(value, viewerZone);
  const refresh = useCallback(async () => {
    const id = detail ? initialAppointments[0]?.id : null;
    const r = await fetch(
      "/api/consultations" +
        (id ? "?id=" + id : caseId ? "?caseId=" + caseId : ""),
      { cache: "no-store" },
    );
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    setItems(id ? [d.appointment] : d.appointments);
  }, [detail, initialAppointments, caseId]);
  useEffect(() => setItems(initialAppointments), [initialAppointments]);
  useRealtimeSync(
    ["teleconsultations", "notifications", "case_documents"],
    () => {
      void refresh().catch(() => {});
    },
  );
  const [attendance, setAttendance] = useState<{id:string; starts_at?:string|null}|null>(null);
  function openAttendance(visit: {id:string; starts_at?:string|null}) {
    setAttendanceNotice("");
    setError("");
    setAttendance(visit);
  }
  async function action(action: string, c: any, extra: any = {}) {
    setBusy(c.id);
    setError("");
    try {
      const r = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: c.id, ...extra }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      await refresh();
      setSchedule(null);
      setCancel(null);
      setCompleting(null);
      return true;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : t("The appointment could not be updated."),
      );
      return false;
    } finally {
      setBusy("");
    }
  }
  async function pay(c: any, accepted = false) {
    setBusy(c.id);
    setError("");
    try {
      let d = paymentReview?.order;
      if (!accepted) {
        const r = await fetch("/api/consultations/payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: c.id,
            action: "order",
            currency: selectedCurrency,
          }),
        });
        d = await r.json();
        if (!r.ok) throw Error(d.error);
        if (d.paid || d.status === "captured") {
          await refresh();
          return;
        }
        setPaymentReview({ appointment: c, order: d });
        return;
      }
      if (!d || paymentReview?.appointment.id !== c.id)
        throw Error("Review the payment amount before continuing.");
      await loadCheckout();
      await new Promise<void>((resolve, reject) => {
        let finished = false;
        const checkout = new (window as any).Razorpay({
          key: d.key,
          order_id: d.orderId,
          amount: d.amount,
          currency: d.currency,
          name: "MedBridge India",
          description: "Specialist video consultation",
          theme: { color: "#0b5c4c" },
          handler: async (result: any) => {
            finished = true;
            try {
              const v = await fetch("/api/consultations/payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: c.id,
                  action: "verify",
                  orderId: result.razorpay_order_id,
                  paymentId: result.razorpay_payment_id,
                  signature: result.razorpay_signature,
                }),
              });
              const value = await v.json();
              if (!v.ok) throw Error(value.error);
              if (value.status === "refund_pending")
                throw Error(
                  "Payment was received after the appointment changed. Your refund is pending; please contact the care team.",
                );
              await refresh();
              setPaymentReview(null);
              resolve();
            } catch (e) {
              reject(e);
            }
          },
          modal: {
            ondismiss: () => {
              setPaymentReview(null);
              if (!finished) resolve();
            },
          },
        });
        checkout.on("payment.failed", () => {
          finished = true;
          reject(
            Error("Payment was not completed. Your appointment remains saved."),
          );
        });
        checkout.open();
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : t("Payment could not be started."),
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="consultation-desk">
      <EditorialDialog
        open={!!paymentReview}
        title="Review your payment"
        onClose={() => !busy && setPaymentReview(null)}
        busy={!!busy}
      >
        {paymentReview && (
          <div className="space-y-5">
            <p className="text-sm text-slate-500">
              <UiCopy value="Specialist consultation with"/>{" "}
              {paymentReview.appointment.doctor?.full_name || "your specialist"}
            </p>
            <p className="text-3xl font-medium">
              {new Intl.NumberFormat("en", {
                style: "currency",
                currency: paymentReview.order.currency,
              }).format(paymentReview.order.amount / 100)}{" "}
              <span className="text-sm text-slate-500">
                {paymentReview.order.currency}
              </span>
            </p>
            <p className="text-sm leading-7 text-slate-600">
              <UiCopy value="This is the exact amount sent to Razorpay."/>{" "}
              {paymentReview.order.currency === "INR"
                ? uiLabel("Your card issuer may convert this INR charge into your card's billing currency and apply its own exchange rate or fees. Eligible international cards can pay when cross-border payments are supported.")
                : uiLabel("Your card issuer may apply conversion or international transaction fees if your card bills in another currency.")}
            </p>
            {selectedCurrency !== paymentReview.order.currency && (
              <p className="rounded-xl bg-[#f2f6f3] p-3 text-sm text-slate-600">
                <UiCopy value="Your display preference is"/> {selectedCurrency}. This checkout
                uses {paymentReview.order.currency}<UiCopy value="; the amount above is what you will authorize."/>
              </p>
            )}
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700"
              >
                {error}
              </FeedbackMessage>
            )}
            <button
              className="editorial-button w-full"
              disabled={!!busy}
              onClick={() => void pay(paymentReview.appointment, true)}
            >
              {busy ? uiLabel("Opening checkout…") : uiLabel("Continue to secure checkout")}
            </button>
          </div>
        )}
      </EditorialDialog>
      {error && (
        <FeedbackMessage role="alert">{error}</FeedbackMessage>
      )}
      {!detail && (
        <div className="workspace-stats" aria-label={t("Appointment overview")}>
          <div><p>{t("Total appointments")}</p><strong>{items.length}</strong></div>
          <div><p>{t("Needs scheduling")}</p><strong>{items.filter(c => (c.workflow_state || c.status) === "requested").length}</strong></div>
          <div><p>{t("Confirmed")}</p><strong>{items.filter(c => ["scheduled", "confirmed"].includes(c.workflow_state || c.status)).length}</strong></div>
          <div><p>{t("Completed")}</p><strong>{items.filter(c => c.status === "completed").length}</strong></div>
        </div>
      )}
      {!detail && actor.role === "doctor" && (() => {
        const paidCompleted = items.filter(c => c.payment_status === "paid" && c.status === "completed" && Number(c.fee_usd) > 0);
        const paidUpcoming = items.filter(c => c.payment_status === "paid" && c.status === "confirmed" && Number(c.fee_usd) > 0);
        const completedUsd = paidCompleted.reduce((sum, c) => sum + Math.round(Number(c.fee_usd) * 100), 0) / 100;
        const upcomingUsd = paidUpcoming.reduce((sum, c) => sum + Math.round(Number(c.fee_usd) * 100), 0) / 100;
        return (
          <div className="mb-4 rounded-2xl border border-slate-200 bg-[#FAFAF9] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-[#0B1F3A]"><UiCopy value="Consultation fee ledger (recorded USD fees)"/></strong>
              <p className="text-[#475569]"><UiCopy value="Completed paid visits:"/> {paidCompleted.length} <UiCopy value="· Upcoming paid visits:"/> {paidUpcoming.length}. Settlement transfers are tracked separately by administration.</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <span><span className="text-[#475569]"><UiCopy value="Completed:"/></span> <strong className="text-[#0B5C4C]">USD {completedUsd.toFixed(2)}</strong></span>
              <span><span className="text-[#475569]"><UiCopy value="Upcoming:"/></span> <strong className="text-[#0B1F3A]">USD {upcomingUsd.toFixed(2)}</strong></span>
            </div>
          </div>
        );
      })()}
      {attendanceNotice && (
        <FeedbackMessage role="status">{attendanceNotice}</FeedbackMessage>
      )}
      {!detail && (
        <div className="consultation-toolbar">
          <div className="flex flex-wrap items-center gap-3">
            <p>
              {items.length} {t("appointments")}
            </p>
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs" role="tablist" aria-label={uiLabel("Appointment view")}>
              <button type="button" role="tab" aria-selected={viewMode === "calendar"} onClick={() => setViewMode("calendar")} className={`mb-filter rounded-full px-3 py-1 transition ${viewMode === "calendar" ? "bg-[#0B5C4C] text-white font-medium" : "text-[#475569]"}`}>{t("Calendar")}</button>
              <button type="button" role="tab" aria-selected={viewMode === "list"} onClick={() => setViewMode("list")} className={`mb-filter rounded-full px-3 py-1 transition ${viewMode === "list" ? "bg-[#0B5C4C] text-white font-medium" : "text-[#475569]"}`}>{t("List")}</button>
            </div>
          </div>
          {actor.role === "patient" && (
            <Link href="/doctors" className="editorial-button">
              {t("Find a specialist")} <ActionArrow />
            </Link>
          )}
          {actor.role === "admin" && (
            <button
              className="editorial-button-outline"
              onClick={async () => {
                try {
                  const r = await fetch("/api/consultations/staff");
                  const d = await r.json();
                  if (!r.ok) throw Error(d.error);
                  setAccounts(d);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {t("Specialist accounts")}
            </button>
          )}
          {items.length > 0 && (
            <div className="consultation-filters">
              <label className="consultation-search">
                <Search size={16} aria-hidden="true" />
                <input
                  aria-label={t("Search appointments")}
                  placeholder={t("Search patient, specialist or case")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <select
                className="editorial-field"
                aria-label={t("Appointment status")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">{t("All appointments")}</option>
                {[
                  ...new Set(items.map((c) => c.workflow_state || c.status)),
                ].map((state) => (
                  <option key={state} value={state}>
                    {t(statusLabel(state))}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
      {!detail && viewMode === "calendar" ? (
        <ConsultationCalendar
          appointments={filtered}
          onAttendance={openAttendance}
          viewerZone={viewerZone}
          canManage={(c) => mayManageConsultation(actor, c)}
          canComplete={(c) => mayCompleteConsultation(actor, c)}
          onSchedule={(c) => {
            setError("");
            setSchedule(c);
            const schedulingZone = actor.timezone || "Asia/Kolkata";
            setScheduleZone(schedulingZone);
            setStart(c.starts_at ? utcToLocalInput(c.starts_at, schedulingZone) : "");
          }}
          onComplete={(c) => {
            setError("");
            setCompleting(c);
            setNotes(c.doctor_summary_notes || "");
          }}
          onCancel={(c) => {
            setError("");
            setCancel(c);
          }}
        />
      ) : !items.length ? (
        <div className="consultation-empty">
          <Calendar size={28} strokeWidth={1.35} />
          <h2>{t("No appointments yet")}</h2>
          <p>
            {t(
              "Consultation requests and confirmed appointments will appear here.",
            )}
          </p>
        </div>
      ) : (
        <div className="consultation-list">
          {!filtered.length && (
            <p className="consultation-empty">
              {t("No appointments match your search.")}
            </p>
          )}
          {filtered.map((c) => {
            const manage = mayManageConsultation(actor, c),
              patient = actor.id === c.patient_id,
              window = roomWindow(c);
            const state = c.workflow_state || c.status;
            return (
              <article
                className={"consultation-card" + (detail ? " is-detail" : "")}
                key={c.id}
              >
                <div className="consultation-card-top">
                  <div className="consultation-person">
                    <span
                      className="consultation-person-icon"
                      aria-hidden="true"
                    >
                      <UserRound size={24} strokeWidth={1.5} />
                    </span>
                    <div>
                      <p className="consultation-kind">
                        {c.consult_type === "video_consult"
                          ? t("Video consultation")
                          : t("Written opinion")}
                      </p>
                      <h2>
                        {patient
                          ? c.doctor?.full_name || t("Specialist consultation")
                          : c.patient?.full_name ||
                            t("Patient details unavailable")}
                      </h2>
                      <p>
                        {!patient && c.doctor?.full_name
                          ? c.doctor.full_name + " · "
                          : ""}
                        {c.hospital?.name}{" "}
                        {c.case?.case_number ? "· " + c.case.case_number : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={"consultation-status is-" + state}>
                      {t(statusLabel(state))}
                    </span>
                    {c.attendance_status && (
                      <span className="inline-flex rounded-full border border-slate-200 bg-[#FAFAF9] px-2.5 py-0.5 text-[11px] text-[#475569]">
                        {String(c.attendance_status).replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                </div>
                {(!patient || detail) && c.patient && (
                  <div className="consultation-contact">
                    <span className="consultation-contact-label">
                      {t("Booked by")}
                      {patient ? ": " + c.patient.full_name : ""}
                    </span>
                    {c.patient.email && (
                      <a href={"mailto:" + c.patient.email}>
                        <Mail size={14} />
                        {c.patient.email}
                      </a>
                    )}
                    {c.patient.phone && (
                      <a href={"tel:" + c.patient.phone}>
                        <Phone size={14} />
                        {c.patient.phone}
                      </a>
                    )}
                    {c.patient.country && <span>{c.patient.country}</span>}
                  </div>
                )}
                <dl className="consultation-facts">
                  <div>
                    <dt>
                      <Clock size={16} />
                      {t(c.starts_at ? "Appointment time" : "Preferred time")}
                    </dt>
                    <dd>{displayDate(c.starts_at || c.preferred_slot)}</dd>
                    <small>{viewerZone}</small>
                    {(c.starts_at || c.preferred_slot) && (
                      <small className="block">
                        {actor.role === "patient"
                          ? "Specialist time: " +
                            formatZonedTime(
                              c.starts_at || c.preferred_slot,
                              c.timezone || "Asia/Kolkata",
                            )
                          : "Patient time: " +
                            formatZonedTime(
                              c.starts_at || c.preferred_slot,
                              c.patient_timezone ||
                                c.patient?.timezone ||
                                "UTC",
                            )}
                      </small>
                    )}
                  </div>
                  <div>
                    <dt>
                      <CreditCard size={16} />
                      {t("Consultation fee")}
                    </dt>
                    <dd>
                      {c.fee_usd != null ? (
                        <PriceDisplay amountUsd={c.fee_usd} />
                      ) : (
                        t("Fee to be confirmed")
                      )}
                    </dd>
                    <small>
                      {t(
                        c.payment_status === "paid"
                          ? "Payment verified"
                          : c.payment_status === "refunded"
                            ? "Refunded"
                            : "Payment not completed",
                      )}
                    </small>
                  </div>
                </dl>
                <div className="consultation-details">
                  <h3>
                    <FileText size={16} />
                    {t(patient ? "Your question" : "Patient question")}
                  </h3>
                  {detail && parseOpinionBrief(c.patient_questions) ? (
                    <OpinionBriefView
                      question={c.patient_questions}
                      summary={c.doctor_summary_notes}
                    />
                  ) : (
                    <p
                      className={detail ? "" : "consultation-question-preview"}
                    >
                      {parseOpinionBrief(c.patient_questions)?.questions ||
                        c.patient_questions ||
                        t("No question provided.")}
                    </p>
                  )}
                  {detail && c.case?.documents?.length > 0 && (
                    <div className="consultation-report-list">
                      <h3>{t("Medical reports")}</h3>
                      <DocumentPreviews
                        files={c.case.documents.map((doc: any) => ({
                          ...doc,
                          url: `/api/consultations/document?id=${c.id}&documentId=${doc.id}`,
                        }))}
                      />
                    </div>
                  )}
                  {detail &&
                    c.doctor_summary_notes &&
                    !parseOpinionBrief(c.patient_questions) && (
                      <>
                        <h3>{t("Specialist summary")}</h3>
                        <p>{c.doctor_summary_notes}</p>
                      </>
                    )}
                </div>
                {patient && state === "awaiting_payment" && (
                  <p className="consultation-next-step">
                    {t(
                      "Your provider has offered this time. Complete payment to confirm it.",
                    )}{" "}
                    {t("Payment window ends")}: {displayDate(c.payment_due_at)}.{" "}
                    {t(
                      "The final INR amount is shown in checkout before you approve payment.",
                    )}
                  </p>
                )}
                {c.status === "cancelled" && c.payment_status === "paid" && (
                  <p className="consultation-next-step">
                    {t(
                      "A refund is pending. Your care team can process it from this appointment.",
                    )}
                  </p>
                )}
                <ConsultationFollowthrough
                  appointment={c}
                  actor={actor}
                  manage={manage}
                />
                <div className="consultation-actions">
                  {!detail && (
                    <Link
                      className="editorial-button-outline"
                      href={"/consultations/" + c.id}
                    >
                      {t("View appointment")} <ActionArrow />
                    </Link>
                  )}
                  {patient &&
                    state === "awaiting_payment" &&
                    c.payment_status !== "paid" && (
                      <button
                        className="editorial-button"
                        disabled={!!busy}
                        onClick={() => void pay(c)}
                      >
                        {t(
                          busy === c.id
                            ? "Preparing checkout…"
                            : "Review and pay",
                        )}
                      </button>
                    )}
                  {manage &&
                    c.consult_type === "video_consult" &&
                    !["completed", "cancelled"].includes(c.status) && (
                      <button
                        className={
                          c.starts_at
                            ? "editorial-button-outline"
                            : "editorial-button"
                        }
                        disabled={!!busy}
                        onClick={() => {
                          setError("");
                          setSchedule(c);
                          const schedulingZone =
                            actor.timezone || "Asia/Kolkata";
                          setScheduleZone(schedulingZone);
                          setStart(
                            c.starts_at
                              ? utcToLocalInput(c.starts_at, schedulingZone)
                              : "",
                          );
                        }}
                      >
                        {t(c.starts_at ? "Reschedule" : "Confirm a time")}
                      </button>
                    )}
                  {c.status === "confirmed" &&
                    c.payment_status === "paid" &&
                    c.consult_type === "video_consult" && (
                      <>
                        <Link
                          className="editorial-button"
                          href={"/consultations/" + c.id + "/room"}
                        >
                          <Video size={16} />
                          {t("Open video room")}
                        </Link>
                        <a
                          className="editorial-button-outline"
                          href={"/api/consultations/calendar?id=" + c.id}
                        >
                          {t("Add to calendar")}
                        </a>
                      </>
                    )}
                  {mayCompleteConsultation(actor, c) &&
                    ((c.status === "confirmed" &&
                      c.payment_status === "paid") ||
                      (c.consult_type === "written_second_opinion" &&
                        c.status === "requested")) && (
                      <button
                        type="button"
                        className="editorial-button"
                        onClick={() => {
                          setError("");
                          setCompleting(c);
                          setNotes(c.doctor_summary_notes || "");
                        }}
                      >
                        {t("Mark as completed")}
                      </button>
                    )}
                  {mayCompleteConsultation(actor, c) &&
                    c.consult_type === "video_consult" &&
                    c.status === "confirmed" &&
                    c.payment_status === "paid" && (
                      <button type="button" disabled={!!busy} className="editorial-button-outline" onClick={() => openAttendance(c)}>
                        {t("Attendance")}
                      </button>
                    )}
                  {mayCompleteConsultation(actor, c) &&
                    c.consult_type === "video_consult" &&
                    !["completed", "cancelled"].includes(c.status) &&
                    c.payment_status !== "paid" && (
                      <p className="w-full text-xs text-[#475569]">
                        <UiCopy value="Waiting for patient payment verification before this video consultation can be marked completed."/>
                      </p>
                    )}
                  {(patient || manage) &&
                    !["completed", "cancelled"].includes(c.status) && (
                      <button
                        className="editorial-button-outline consultation-cancel-button"
                        disabled={!!busy}
                        onClick={() => {
                          setError("");
                          setCancel(c);
                        }}
                      >
                        {t("Cancel appointment")}
                      </button>
                    )}
                  {manage &&
                    c.status === "cancelled" &&
                    c.payment_status === "paid" && (
                      <button
                        className="editorial-button-outline"
                        disabled={!!busy}
                        onClick={async () => {
                          setBusy(c.id);
                          try {
                            const r = await fetch("/api/consultations/refund", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: c.id }),
                            });
                            const d = await r.json();
                            if (!r.ok) throw Error(d.error);
                            await refresh();
                          } catch (e) {
                            setError((e as Error).message);
                          } finally {
                            setBusy("");
                          }
                        }}
                      >
                        {t("Process full refund")}
                      </button>
                    )}
                </div>
                {c.status === "confirmed" &&
                  c.consult_type === "video_consult" &&
                  !window.open && (
                    <p className="ai-small">{t(window.reason)}</p>
                  )}
              </article>
            );
          })}
        </div>
      )}
      <EditorialDialog
        open={!!schedule}
        title={t("Confirm appointment time")}
        onClose={() => !busy && setSchedule(null)}
        busy={!!busy}
      >
        {error && (
          <FeedbackMessage className="ai-inline-error" role="alert">
            {error}
          </FeedbackMessage>
        )}
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              void action("schedule", schedule, {
                startsAt: localDateToUtc(start, scheduleZone),
                timezone: scheduleZone,
              });
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <div className="space-y-2 text-sm">
            <UiCopy value="Scheduling timezone"/>
            <TimezoneSelect value={scheduleZone} onChange={setScheduleZone} />
          </div>
          <label className="block text-sm">
            {t("Date and time")}
            <input
              type="datetime-local"
              required
              className="editorial-field mt-2"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <p className="ai-small">
            {scheduleZone}.{" "}
            {t(
              "The patient receives the offered time and a secure payment step. A private room is created after payment is verified.",
            )}
          </p>
          {start && schedule && (
            <p className="rounded-xl bg-[#f2f6f3] p-3 text-sm leading-6 text-slate-600">
              {(() => {
                try {
                  const instant = localDateToUtc(start, scheduleZone);
                  return (
                    <>
                      Specialist / scheduling time:{" "}
                      {formatZonedTime(instant, scheduleZone)}
                      <br />
                      Patient's time:{" "}
                      {formatZonedTime(
                        instant,
                        schedule.patient_timezone ||
                          schedule.patient?.timezone ||
                          "UTC",
                      )}
                    </>
                  );
                } catch (e) {
                  return (e as Error).message;
                }
              })()}
            </p>
          )}
          <button className="editorial-button" disabled={!!busy}>
            {t(busy ? "Saving…" : "Confirm time and notify")}
          </button>
        </form>
      </EditorialDialog>
      <EditorialDialog
        open={!!cancel}
        title={t("Cancel this appointment?")}
        busy={!!busy}
        onClose={() => !busy && setCancel(null)}
      >
        {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
        <p>
          {t(
            "All participants will be notified. Captured payments will be marked for a full refund.",
          )}
        </p>
        <button
          className="editorial-button-outline consultation-cancel-button mt-5"
          disabled={!!busy}
          onClick={() =>
            void action("cancel", cancel, {
              reason: "Cancelled from appointment workspace",
            })
          }
        >
          {t(busy ? "Cancelling…" : "Confirm cancellation")}
        </button>
      </EditorialDialog>
      <EditorialDialog open={!!attendance} title={t("Attendance")} busy={!!busy} onClose={() => !busy && setAttendance(null)}>
        {attendance && <form className="space-y-4" onSubmit={async e => {
          e.preventDefault();
          const status = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value;
          if (!status || busy) return;
          if (!attendance.starts_at || !(Date.now() >= Date.parse(attendance.starts_at) + 900000)) {
            setError(t("Record attendance 15 minutes after the start time."));
            return;
          }
          const note = String(new FormData(e.currentTarget).get("note") || "").trim();
          if (note.length < 5) return setError(t("Enter 5 to 1000 characters."));
          if (await action("attendance", attendance, {status, note})) {
            setAttendance(null);
            setAttendanceNotice(t("Attendance recorded"));
          }
        }}>
          <label className="block text-sm text-[#475569]">
            {t("Add attendance evidence without clinical details.")}
            <textarea className="editorial-field mt-2" required minLength={5} maxLength={1000} rows={3} name="note"/>
          </label>
          {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
          <div className="flex flex-wrap gap-2">
            <button value="attended" disabled={!!busy} className="editorial-button">{t("Mark attended")}</button>
            <button value="patient_no_show" disabled={!!busy} className="editorial-button-outline">{t("No-show")}</button>
          </div>
        </form>}
      </EditorialDialog>
      <EditorialDialog
        open={!!completing}
        title={t("Mark consultation as completed")}
        busy={!!busy}
        onClose={() => !busy && setCompleting(null)}
      >
        {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void action("complete", completing, { notes });
          }}
        >
          <p className="text-xs text-[#475569]">
            <UiCopy value="Saving your specialist summary closes the video room, marks this consultation completed, notifies the patient, and unlocks follow-up rehabilitation plans and patient reviews."/>
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-[#FAFAF9] px-3 py-1 text-[#0B1F3A] hover:border-[#0B5C4C]"
              onClick={() =>
                setNotes((prev) => prev || "Consultation completed.\n\n1. Clinical review:\n2. Recommended investigations / next steps:\n3. Follow-up timing:\n\nNote: Discuss any urgent or changing symptoms with a local emergency service.")
              }
            >
              <UiCopy value="Insert summary template"/>
            </button>
          </div>
          <textarea
            required
            maxLength={10000}
            className="editorial-field"
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("Write the specialist summary for the patient")}
          />
          <button className="editorial-button" disabled={!!busy}>
            {t("Save summary and mark completed")}
          </button>
        </form>
      </EditorialDialog>
      <EditorialDialog
        open={!!accounts}
        title={t("Link specialist accounts")}
        onClose={() => setAccounts(null)}
      >
        {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
        {mailNotice && (
          <FeedbackMessage role="status">{mailNotice}</FeedbackMessage>
        )}
        <button
          type="button"
          className="editorial-button-outline mb-5"
          disabled={!!busy}
          onClick={async () => {
            setBusy("email-check");
            setError("");
            setMailNotice("");
            try {
              const response = await fetch("/api/consultations/staff", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "check-email" }),
              });
              const result = await response.json();
              if (!response.ok)
                throw Error(result.error || "Email connection failed.");
              setMailNotice(result.message);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy("");
            }
          }}
        >
          {t(
            busy === "email-check"
              ? "Checking Gmail…"
              : "Check email connection",
          )}
        </button>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const r = await fetch("/api/consultations/staff", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  doctorId: linkDoc,
                  accountId: linkAccount,
                }),
              });
              const d = await r.json();
              if (!r.ok) throw Error(d.error);
              setAccounts(null);
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <p className="ai-small">
            {t(
              "Directory profiles do not have a default password. Invite the specialist at their own email address to set a password, or link an existing specialist account. They sign in using the regular Sign in page.",
            )}
          </p>
          <select
            required
            className="editorial-field"
            value={linkDoc}
            onChange={(e) => setLinkDoc(e.target.value)}
          >
            <option value="">{t("Choose specialist")}</option>
            {accounts?.doctors?.map((d: any) => (
              <option key={d.id} value={d.id}>
                {d.full_name} ·{" "}
                {t(
                  accounts.accounts?.some(
                    (a: any) => a.affiliated_doctor_id === d.id,
                  )
                    ? "Account linked"
                    : "Invitation needed",
                )}
              </option>
            ))}
          </select>
          <select
            required
            className="editorial-field"
            value={linkAccount}
            onChange={(e) => setLinkAccount(e.target.value)}
          >
            <option value="">{t("Choose sign-in account")}</option>
            {accounts?.accounts?.map((a: any) => (
              <option key={a.id} value={a.id}>
                {a.full_name} · {a.email}
              </option>
            ))}
          </select>
          <button className="editorial-button">{t("Link account")}</button>
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <p className="ai-small">
              {t(
                "Or invite a specialist using their work email. Gmail sends a private account activation link.",
              )}
            </p>
            <input
              type="email"
              className="editorial-field"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder={t("Specialist email")}
            />
            <button
              type="button"
              disabled={!!busy || !linkDoc || !inviteEmail}
              className="editorial-button-outline"
              onClick={async () => {
                setBusy("invite");
                setError("");
                try {
                  const r = await fetch("/api/consultations/staff", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "invite",
                      doctorId: linkDoc,
                      email: inviteEmail,
                    }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw Error(d.error);
                  setAccounts(null);
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy("");
                }
              }}
            >
              {t(
                busy === "invite" ? "Sending invitation…" : "Invite specialist",
              )}
            </button>
          </div>
        </form>
      </EditorialDialog>
      {bookingDoctor && (
        <ConsultBookingModal
          isOpen={booking}
          onClose={() => setBooking(false)}
          doctor={bookingDoctor}
          initialActor={actor}
          consultType={bookingType}
        />
      )}
    </section>
  );
}
