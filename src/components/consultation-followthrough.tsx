"use client";
import Link from "@/components/workspace-link";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { useLanguage } from "@/context/language-context";
import { localDateToUtc } from "@/lib/geography";
import { EditorialDialog } from "./editorial-dialog";
export function ConsultationFollowthrough({
  appointment: c,
  actor,
  manage,
}: {
  appointment: any;
  actor: any;
  manage: boolean;
}) {
  const { t } = useLanguage(),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [intake, setIntake] = useState<any>(null);
  const patient = actor.id === c.patient_id;
  async function request(body: any, url = "/api/workspace") {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const b = await r.json();
    if (!r.ok) throw Error(b.error);
    return b;
  }
  return (
    <div className="mt-5 border-t border-[#dde7e2] pt-4">
      {c.patient?.account_holder_name &&
        c.patient.account_holder_name !== c.patient.full_name && (
          <p className="text-sm">
            {t("Booked by")}: {c.patient.account_holder_name} · {t("Patient")}:{" "}
            {c.patient.full_name}
          </p>
        )}
      <div className="readiness-actions">
        {patient &&
          !["completed", "cancelled"].includes(c.status) &&
          c.consult_type === "video_consult" && (
            <button
              className="editorial-button-secondary"
              onClick={() => setOpen(true)}
            >
              {t("Request a different time")}
            </button>
          )}
        {patient && (
          <Link className="editorial-button-secondary" href="/workspace/intake">
            {t("Review patient intake")}
          </Link>
        )}
        {!patient && manage && (
          <button
            className="editorial-button-secondary"
            onClick={async () => {
              try {
                const r = await fetch(
                  "/api/workspace?section=intake&patientId=" + c.patient_id,
                );
                const b = await r.json();
                if (!r.ok) throw Error(b.error);
                setIntake(b.intake || { empty: true });
              } catch (e) {
                setNotice((e as Error).message);
              }
            }}
          >
            {t("Patient intake brief")}
          </button>
        )}
        {(patient || actor.role === "admin") &&
          c.payment_status !== "unpaid" && (
            <a
              className="editorial-button-secondary"
              href={`/api/consultations/receipt?id=${c.id}`}
              target="_blank"
              rel="noopener"
            >
              {t("Payment receipt")}
            </a>
          )}
        {c.doctor_summary_notes && (
          <a
            className="editorial-button-secondary"
            href={`/api/consultations/summary?id=${c.id}`}
            target="_blank"
            rel="noopener"
          >
            {t("Download specialist review")}
          </a>
        )}
        <Link className="editorial-button-secondary" href="/workspace/care">
          {t("Care actions & review requests")}
        </Link>
      </div>
      <FeedbackMessage role="status" className="text-sm mt-3">
        {t(notice)}
      </FeedbackMessage>
      {manage &&
        c.starts_at &&
        Date.parse(c.starts_at) < Date.now() - 15 * 60000 &&
        c.status !== "cancelled" && (
          <form
            className="mt-4 flex flex-wrap gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              try {
                await request(
                  {
                    action: "attendance",
                    id: c.id,
                    status: f.get("status"),
                    note: f.get("note"),
                  },
                  "/api/consultations",
                );
                setNotice("Attendance recorded.");
              } catch (e) {
                setNotice((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="text-sm">
              {t("Attendance")}
              <select
                className="editorial-field mt-2"
                name="status"
                defaultValue={
                  c.attendance_status === "not_recorded"
                    ? "attended"
                    : c.attendance_status
                }
              >
                <option value="attended">{t("Attended")}</option>
                <option value="patient_no_show">
                  {t("Patient did not attend")}
                </option>
                <option value="provider_no_show">
                  {t("Provider did not attend")}
                </option>
              </select>
            </label>
            <label className="text-sm flex-1">
              {t("Attendance note")}
              <input
                className="editorial-field mt-2"
                name="note"
                minLength={5}
                required
                maxLength={1000}
              />
            </label>
            <button
              disabled={busy}
              className="editorial-button-secondary self-end"
            >
              {t("Record attendance")}
            </button>
          </form>
        )}
      <EditorialDialog
        open={open}
        title={t("Request a different time")}
        onClose={() => setOpen(false)}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const f = new FormData(e.currentTarget);
              await request({
                section: "care",
                action: "create",
                kind: "reschedule",
                title: "Appointment time change",
                description: f.get("note"),
                consultationId: c.id,
                data: {
                  proposedStart: localDateToUtc(
                    String(f.get("start")),
                    actor.timezone || "UTC",
                  ),
                  timezone: actor.timezone || "UTC",
                },
              });
              setNotice(
                "Your time change request is awaiting provider review. Your existing appointment stays in place until accepted.",
              );
              setOpen(false);
            } catch (e) {
              setNotice((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-sm">
            {t(
              "The provider must accept this change. Your existing appointment stays in place until then. A paid consultation keeps its captured payment when rescheduled.",
            )}
          </p>
          <label className="block text-sm">
            {t("New preferred time")} · {actor.timezone || "UTC"}
            <input
              type="datetime-local"
              name="start"
              required
              className="editorial-field mt-2"
            />
          </label>
          <label className="block text-sm">
            {t("Reason or alternative times")}
            <textarea
              name="note"
              required
              minLength={5}
              maxLength={2000}
              className="editorial-field mt-2"
            />
          </label>
          <button className="editorial-button" disabled={busy}>
            {t("Send time change request")}
          </button>
        </form>
      </EditorialDialog>
      <EditorialDialog
        open={!!intake}
        title={t("Patient-confirmed intake")}
        onClose={() => setIntake(null)}
      >
        {intake?.empty ? (
          <p>
            {t(
              "The patient has not confirmed their intake yet. Ask them to review Patient intake before the consultation.",
            )}
          </p>
        ) : (
          <dl className="readiness-facts">
            {Object.entries(intake || {})
              .filter(([k]) => !["owner_id", "version"].includes(k))
              .map(([k, v]) => (
                <div className="col-span-2" key={k}>
                  <dt>{t(k.replace(/_/g, " "))}</dt>
                  <dd className="whitespace-pre-wrap">
                    {String(v || t("Not provided"))}
                  </dd>
                </div>
              ))}
          </dl>
        )}
      </EditorialDialog>
    </div>
  );
}
