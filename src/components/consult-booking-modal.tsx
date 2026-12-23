"use client";
import {Waitlist} from "@/components/care-tools";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Doctor } from "@/types/database";
import { EditorialDialog } from "./editorial-dialog";
import { PriceDisplay } from "./price-display";
import { uploadReport, responseJson } from "@/lib/report-upload";
import { useLanguage } from "@/context/language-context";
import { bookingIdentity } from "@/lib/booking-identity";
import { TimezoneSelect } from "./country-fields";
import {
  browserTimezone,
  formatZonedTime,
  localDateToUtc,
} from "@/lib/geography";
import { ReportPicker } from "./report-picker";
import {
  attachVaultReports,
  savePersonalReport,
} from "@/lib/personal-vault-client";
import { validateReport } from "@/lib/upload-policy";
export function ConsultBookingModal({
  isOpen,
  onClose,
  consultType = "video",
  doctor,
  availableDoctors = [],
  initialActor,
  initialNotes = "",
}: {
  isOpen: boolean;
  onClose: () => void;
  consultType: "video" | "written_opinion";
  doctor?: Doctor | null;
  availableDoctors?: Doctor[];
  initialActor?: any;
  initialNotes?: string;
}) {
  const { t } = useLanguage(),
    router = useRouter();
  const [actor, setActor] = useState<any>(initialActor),
    [ready, setReady] = useState(!!initialActor),
    [docId, setDocId] = useState(doctor?.id || ""),
    [date, setDate] = useState(""),
    [notes, setNotes] = useState(initialNotes),
    [consent, setConsent] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState<any>(null);
  const request = useRef("");
  const [vaultIds, setVaultIds] = useState<string[]>([]),
    [saveToVault, setSaveToVault] = useState(false);
  const current = availableDoctors.find((d) => d.id === docId) || doctor;
  const [zone, setZone] = useState("UTC");
  useEffect(() => {
    setZone(actor?.timezone || browserTimezone());
  }, [actor?.timezone]);
  const video = consultType === "video";
  const [availability, setAvailability] = useState<any>(null);
  useEffect(() => {
    if (!isOpen || !current?.id) return;
    let active = true;
    setAvailability(null);
    fetch("/api/consultations/availability?doctorId=" + current.id)
      .then(async (r) => {
        const b = await r.json();
        if (!r.ok) throw Error(b.error);
        if (active) setAvailability(b);
      })
      .catch((e) => {
        if (active) setAvailability({ error: e.message });
      });
    return () => {
      active = false;
    };
  }, [isOpen, current?.id]);

  useEffect(() => {
    if (isOpen && initialNotes) setNotes(initialNotes);
  }, [isOpen, initialNotes]);
  useEffect(() => {
    if (!isOpen) return;
    if (initialActor) {
      setActor(initialActor);
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    setError("");
    bookingIdentity()
      .then((identity) => {
        if (active) {
          setActor(identity);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setError(
            t(
              "Your sign-in could not be checked. Close this window and try again.",
            ),
          );
          setReady(false);
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen, initialActor]);
  useEffect(() => {
    if (doctor) setDocId(doctor.id);
  }, [doctor]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !current) return;
    if (availability && !availability.onboarded) {
      setError(
        t(
          "This specialist needs onboarding before booking. Please contact the care team.",
        ),
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (file) validateReport(file);
      request.current ||= crypto.randomUUID();
      const r = await fetch("/api/cases/book-consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: current.id,
          consultType,
          requestId: request.current,
          preferredStart: video ? localDateToUtc(date, zone) : undefined,
          timezone: zone,
          conditionNotes: notes,
        }),
      });
      const d = await responseJson(r);
      if (!r.ok) throw Error(d.error);
      if (file)
        try {
          await uploadReport(file, d.caseId);
        } catch {
          setError(
            t(
              "Your request is saved. Attach your report from the case workspace.",
            ),
          );
        }
      try {
        if (vaultIds.length) await attachVaultReports(vaultIds, d.caseId);
        if (file && saveToVault)
          await savePersonalReport(file, {
            group: "Consultation reports",
            tags: [current.specialty],
            description: "Saved when requesting a consultation",
          });
      } catch (e) {
        setError("Your request is saved. " + (e as Error).message);
      }
      setSaved(d);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : t("The appointment request could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <EditorialDialog
      open={isOpen}
      onClose={() => !busy && onClose()}
      busy={busy}
      title={t(
        saved
          ? "Request received"
          : video
            ? "Book a video consultation"
            : "Request a written opinion",
      )}
    >
      {error && (
        <FeedbackMessage className="ai-inline-error" role="alert">
          {error}
        </FeedbackMessage>
      )}
      {saved ? (
        <div className="space-y-5">
          <p>
            {t(
              "Your request is saved. The specialist or hospital will confirm a suitable time before you pay.",
            )}
          </p>
          <button
            className="editorial-button"
            onClick={() => {
              onClose();
              router.push("/consultations/" + saved.consultationId);
            }}
          >
            {t("Open appointment")} <ActionArrow />
          </button>
        </div>
      ) : ready && !actor ? (
        <div className="space-y-5">
          <p>
            {t(
              "Sign in to book a consultation. Appointment emails and reminders go to your signed-in email address.",
            )}
          </p>
          <Link
            className="editorial-button"
            href={
              "/login?next=" +
              encodeURIComponent(
                "/consultations?doctor=" +
                  (current?.id || "") +
                  "&type=" +
                  consultType,
              )
            }
          >
            {t("Sign in to continue")} <ActionArrow />
          </Link>
        </div>
      ) : ready && actor.role !== "patient" ? (
        <p>
          {t(
            "Use a patient account to book a consultation. Staff can manage appointments in their workspace.",
          )}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {availableDoctors.length > 0 && (
            <label className="block text-sm">
              {t("Specialist")}
              <select
                required
                className="editorial-field mt-2"
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
              >
                <option value="">{t("Choose specialist")}</option>
                {availableDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} · {d.specialty}
                  </option>
                ))}
              </select>
            </label>
          )}
          {current && (
            <div className="consult-booking-specialist">
              <div>
                <strong>{current.full_name}</strong>
                <p>{current.specialty}</p>
              </div>
              {video && current.teleconsult_fee_usd != null ? (
                <PriceDisplay amountUsd={current.teleconsult_fee_usd} />
              ) : (
                <span>{t("Fee to be confirmed")}</span>
              )}
            </div>
          )}
          <p className="text-sm text-slate-500" aria-live="polite">
            {ready ? (
              <>
                {t("Booking as")} <strong>{actor?.full_name}</strong>.{" "}
              </>
            ) : (
              t("You can fill in your request while we check your sign-in. ")
            )}
            {t(
              "Emails and reminders use the email address on your signed-in account.",
            )}
          </p>
          {current && (
            <div className="rounded-xl bg-[#f2f6f3] p-3 text-sm leading-6">
              <strong>
                {t(
                  availability?.onboarded
                    ? "Consultation requests available"
                    : availability
                      ? "Directory listing — care team introduction required"
                      : "Checking provider readiness…",
                )}
              </strong>
              {video&&actor?.role==="patient"&&availability?.onboarded&&<Waitlist key={current.id} id={current.id} choose={start=>{request.current="";setZone("UTC");setDate(new Date(start).toISOString().slice(0,16))}}/>}
              {availability?.error && <p>{availability.error}</p>}
              {availability?.availability
                ?.filter((s: any) => s.kind === "available")
                .slice(0, 5)
                .map((s: any) => (
                  <p key={s.starts_at}>
                    {formatZonedTime(s.starts_at, zone)} —{" "}
                    {formatZonedTime(s.ends_at, zone)}
                  </p>
                ))}
              <Link href="/workspace/intake" className="underline">
                {t("Review patient intake before your consultation")}
              </Link>
            </div>
          )}
          {video && (
            <div className="space-y-3">
              <div className="space-y-2 text-sm">
                <UiCopy value="Your timezone"/>
                <TimezoneSelect value={zone} onChange={setZone} />
              </div>
              <label className="block text-sm">
                {t("Preferred date and time")}
                <input
                  type="datetime-local"
                  required
                  className="editorial-field mt-2"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <span className="mt-2 block text-xs text-slate-500">
                  {zone} ·{" "}
                  {t("The specialist confirms the final time before payment.")}
                </span>
              </label>
              {date && (
                <p className="rounded-xl bg-[#f2f6f3] p-3 text-sm leading-6 text-slate-600">
                  {(() => {
                    try {
                      const instant = localDateToUtc(date, zone);
                      return (
                        <>
                          Your time: {formatZonedTime(instant, zone)}
                          <br />
                          Specialist in India:{" "}
                          {formatZonedTime(instant, "Asia/Kolkata")}
                        </>
                      );
                    } catch (e) {
                      return (e as Error).message;
                    }
                  })()}
                </p>
              )}
            </div>
          )}
          <label className="block text-sm">
            {t("Your question")}
            <textarea
              required
              maxLength={8000}
              rows={3}
              className="editorial-field mt-2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <ReportPicker
            condition={[current?.specialty, notes].join(" ")}
            onFile={setFile}
            selected={vaultIds}
            onSelect={setVaultIds}
            saveNew={saveToVault}
            onSaveNew={setSaveToVault}
          />
          <label className="flex gap-3 items-start text-sm text-slate-600">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1"
            />
            {t(
              "I consent to sharing my question with the assigned specialist and hospital. This service is not for emergencies.",
            )}
          </label>
          <p className="text-xs text-slate-500">
            {t(
              "No payment is taken when you send this request. Review the confirmed schedule and exact checkout amount before paying.",
            )}
          </p>
          <button
            className="editorial-button w-full"
            disabled={busy || !current || !ready}
          >
            {t(busy ? "Saving request…" : "Request consultation")} <ActionArrow />
          </button>
        </form>
      )}
    </EditorialDialog>
  );
}
