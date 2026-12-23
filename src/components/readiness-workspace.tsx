"use client";
import {Receipt,Replacements} from "./followthrough";
import {Changes} from "./coordination";
import {UiCopy} from "@/components/ui-copy";
import {FamilyRecovery} from "./extensions";
import { confirmAction } from "@/components/confirmation-provider";
import { FeedbackMessage } from "@/components/feedback";
import Link from "@/components/workspace-link";
import { ServiceSchedule } from "./service-schedule";
import { JourneyForm } from "./journey-form";
import { SystemReadiness } from "./system-readiness";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/language-context";
import { formatZonedTime, localDateToUtc } from "@/lib/geography";
import { TimezoneSelect } from "./country-fields";
import { EditorialDialog } from "./editorial-dialog";
import { workSections, type WorkSection } from "@/lib/readiness-labels";

async function api(body: any) {
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const b = await r.json();
  if (!r.ok) throw Error(b.error);
  return b;
}
const value = (f: FormData, k: string) => String(f.get(k) || "");
const ended = [
  "completed",
  "cancelled",
  "closed",
  "rejected",
  "settled",
  "expired",
];
export function ReadinessWorkspace({
  section,
  actor,
}: {
  section: WorkSection;
  actor: any;
}) {
  const { t } = useLanguage(),
    search = useSearchParams();
  const [data, setData] = useState<any>({ items: [], cases: [] }),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [detail, setDetail] = useState<any>(null),
    [change, setChange] = useState<any>(null),
    [zone, setZone] = useState(actor.timezone || "UTC"),
    [delegated, setDelegated] = useState<any>(null),
    [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const request = useRef(0);
  const ops = ["admin", "coordinator", "case_manager"].includes(actor.role),
    reviewer = ["admin", "compliance_reviewer"].includes(actor.role),
    clinical = ["doctor", "provider_owner"].includes(actor.role);
  const load = useCallback(async () => {
    const version = ++request.current;
    setLoading(true);
    setLoadError("");
    try {
      const r = await fetch(`/api/workspace?section=${section}&page=${page}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
      const b = await r.json();
      if (!r.ok) throw Error(b.error || "This workspace could not be loaded.");
      if (version === request.current) {
        setData(b);
        setLoaded(true);
      }
    } catch (e) {
      if (version === request.current)
        setLoadError(
          e instanceof Error
            ? e.message
            : "This workspace could not be loaded.",
        );
      throw e;
    } finally {
      if (version === request.current) setLoading(false);
    }
  }, [section, page]);
  async function open(id: string) {
    const r = await fetch(`/api/workspace?section=${section}&item=${id}`, {
      cache: "no-store",
    });
    const b = await r.json();
    if (!r.ok) throw Error(b.error);
    setDetail(b);
  }
  useEffect(() => {
    void load().catch(() => {});
    return () => {
      request.current++;
    };
  }, [load]);
  useEffect(() => {
    const id = search.get("item");
    if (id) void open(id).catch((e) => setNotice(e.message));
  }, [search, section]);
  async function submit(body: any) {
    if (
      ["cancelled", "rejected"].includes(body.status) &&
      !(await confirmAction({
        title:
          body.status === "cancelled"
            ? "Cancel this request?"
            : "Reject this request?",
        message:
          "This changes the request for everyone involved. Check the details and your reason before continuing. Its history will be retained.",
        label:
          body.status === "cancelled"
            ? "Confirm cancellation"
            : "Confirm rejection",
      }))
    )
      return null;
    setBusy(true);
    setNotice("");
    try {
      const r = await api({ section, ...body });
      setNotice(t("Saved. Everyone involved can see the latest update."));
      await load().catch(() => {});
      if (detail?.item?.id) await open(detail.item.id);
      return r;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }
  function date(v: string) {
    return v ? formatZonedTime(v, actor.timezone || "UTC") : t("Not set");
  }
  const field = (
    label: string,
    name: string,
    type = "text",
    required = false,
    defaultValue?: string,
  ) => (
    <label className="readiness-label">
      {t(label)}
      <input
        className="editorial-field mt-2"
        name={name}
        type={type}
        step={type === "number" ? "0.01" : undefined}
        required={required}
        defaultValue={defaultValue}
        maxLength={type === "text" ? 1000 : undefined}
      />
    </label>
  );
  const area = (label: string, name: string, defaultValue?: string) => (
    <label className="readiness-label">
      {t(label)}
      <textarea
        className="editorial-field mt-2"
        name={name}
        rows={3}
        maxLength={4000}
        defaultValue={defaultValue}
      />
    </label>
  );
  const select = (
    label: string,
    name: string,
    options: { value: string; label: string }[],
    required = true,
  ) => (
    <label className="readiness-label">
      {t(label)}
      <select className="editorial-field mt-2" name={name} required={required}>
        <option value="">{t("Choose an option")}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    </label>
  );
  function actionLabel(status: string) {
    return (
      (
        {
          quoted: "Send quote",
          reviewing: "Start review",
          waiting_patient: "Request patient reply",
          completed: "Mark complete",
          cancelled: "Cancel request",
          accepted: "Accept request",
          rejected: "Reject request",
          verified: "Verify credential",
          expired: "Mark expired",
          resolved: "Resolve request",
          closed: "Close request",
          open: "Reopen request",
          settled: "Record settlement",
          disputed: "Raise dispute",
          ready: "Approve privacy review",
          retained: "Record retention hold",
          in_progress: "Start service",
        } as Record<string, string>
      )[status] || status.replaceAll("_", " ")
    );
  }
  function actions(w: any) {
    if (ended.includes(w.status)) return [];
    if (w.kind === "ticket")
      return ops
        ? ["reviewing", "waiting_patient", "resolved"]
        : w.status === "resolved"
          ? ["closed", "open"]
          : ["cancelled"];
    if (w.kind === "reschedule")
      return reviewer || clinical ? ["accepted", "rejected"] : ["cancelled"];
    if (w.kind === "credential")
      return reviewer ? ["verified", "rejected", "expired"] : [];
    if (w.kind === "privacy")
      return reviewer ? ["reviewing", "retained", "ready"] : [];
    if (w.kind === "obligation")
      return ops ? ["reviewing", "settled", "disputed", "cancelled"] : [];
    if (w.kind === "partner_order")
      return w.owner_id === actor.id
        ? w.status === "quoted"
          ? ["accepted", "cancelled"]
          : ["accepted", "in_progress"].includes(w.status)
            ? ["disputed"]
            : ["cancelled"]
        : w.status === "open"
          ? ["quoted", "rejected"]
          : w.status === "accepted"
            ? ["in_progress"]
            : w.status === "in_progress"
              ? ["completed"]
              : w.status === "disputed" && ops
                ? ["resolved"]
                : [];
    return ops || clinical
      ? ["reviewing", "waiting_patient", "completed", "cancelled"]
      : [];
  }
  const instructions: Partial<Record<WorkSection, string>> = {
    care: "Follow the next action, its owner and agreed due date. Clinical reviews and new services are arranged with the provider.",
    support:
      "Raise a concern, follow replies and confirm when it is resolved. For emergencies, use local emergency services.",
    intake:
      "Confirm the patient's details before a consultation. These details support your clinician and do not replace a clinical assessment.",
    credentials:
      "Submit official registration evidence. An independent reviewer records the decision, source and expiry.",
    finance:
      "Gateway transactions and manually recorded obligations are shown separately. Recording a settlement does not charge or transfer money.",
    caregivers:
      "Give a family member limited, time-bound access using their own verified patient account. They cannot pay, book or change your medical record.",
    sharing:
      "This history records authenticated report access. Existing copies shared with a treating provider may be subject to their retention responsibilities.",
    availability:
      "Publish available hours or block time off. All times are stored as UTC instants and displayed in the selected timezone.",
    privacy:
      "Request a retention/deletion review. Existing clinical or payment obligations may require some records to be retained with a documented reason.",
    services:
      "Review a partner quote and its terms before accepting. A service request does not charge you or guarantee an external reservation.",
    operations:
      "Review delayed work, unassigned cases, delivery failures and patient-reported answer issues.",
    team: "Grant hospital-specific scheduling, quotation, billing or clinical access. Removing a grant stops delegated access; core owner and assigned clinician roles remain.",
  };
  const createKind =
    section === "support"
      ? "ticket"
      : section === "credentials"
        ? "credential"
        : section === "finance"
          ? "obligation"
          : section === "privacy"
            ? "privacy"
            : "task";
  const canCreate =
    section === "support" ||
    (section === "care" && (ops || clinical)) ||
    (section === "credentials" && (clinical || actor.role === "admin")) ||
    (section === "finance" && ops) ||
    (section === "privacy" && actor.role === "patient");
  const listTitle =
    (
      {
        care: "Care requests & actions",
        support: "Support requests",
        credentials: "Credential reviews",
        finance: "Recorded obligations",
        services: "Service requests",
        privacy: "Privacy reviews",
        operations: "Requests & actions",
      } as Record<string, string>
    )[section] || "Requests & actions";
  if (!loaded)
    return (
      <section
        className="readiness-card"
        aria-label={t(workSections[section])}
        aria-busy={loading}
      >
        {loadError ? (
          <div className="workspace-load-error" role="alert">
            <p>{t(loadError)}</p>
            <button
              className="editorial-button-secondary"
              onClick={() => void load().catch(() => {})}
            >
              {t("Try again")}
            </button>
          </div>
        ) : (
          <div className="workspace-loading" role="status">
            <span className="workspace-loading-bar" />
            <span className="workspace-loading-bar" />
            <p>
              {t(
                section === "finance"
                  ? "Loading payments and obligations…"
                  : "Loading your workspace…",
              )}
            </p>
          </div>
        )}
      </section>
    );
  return (
    <div className="readiness-workspace" aria-busy={loading}>
      {section==="services"&&actor.role==="local_partner"&&<Changes/>}
      {loadError && (
        <div className="workspace-load-error" role="alert">
          <p>{t(loadError)}</p>
          <button
            className="editorial-button-secondary"
            onClick={() => void load().catch(() => {})}
          >
            {t("Try again")}
          </button>
        </div>
      )}
      {loading && (
        <p className="workspace-refreshing" role="status">
          {t("Updating workspace…")}
        </p>
      )}
      <p className="readiness-intro">{t(instructions[section] || "")}</p>
      <FeedbackMessage role="status" className="readiness-notice">
        {t(notice)}
      </FeedbackMessage>
      {section === "operations" && (
        <>
          {actor.role === "admin" && <SystemReadiness />}
          <div className="readiness-metrics">
            {Object.entries(data.metrics || {})
              .filter(([k, v]) => typeof v === "number")
              .map(([k, v]) => (
                <div className="readiness-card" key={k}>
                  <p>{t(k.replace(/([A-Z])/g, " $1"))}</p>
                  <strong className="text-2xl">{String(v)}</strong>
                </div>
              ))}
          </div>
          <div className="readiness-grid">
            <section className="readiness-card">
              <h2>{t("Overdue actions")}</h2>
              {data.overdue?.length ? (
                data.overdue.map((w: any) => (
                  <Link
                    className="readiness-row"
                    key={w.id}
                    href={`/workspace/care?item=${w.id}`}
                  >
                    {w.title}
                    <span>{date(w.due_at)}</span>
                  </Link>
                ))
              ) : (
                <p>{t("No overdue actions.")}</p>
              )}
            </section>
            <section className="readiness-card">
              <h2>{t("Delivery & ownership")}</h2>
              <p>
                {t("Failed email jobs")}: {data.failedEmails || 0}
              </p>
              <p>
                {t("Unassigned active cases")}: {data.unassignedCases || 0}
              </p>
              <p>
                {t(
                  "Consultation metrics cover the last 30 days. Queue counts show current state.",
                )}
              </p>
            </section>
          </div>
          <section className="readiness-card">
            <h2>{t("Case assignment & handover")}</h2>
            <form
              className="readiness-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await submit({
                  action: "assign-case",
                  caseId: value(f, "caseId"),
                  assigneeId: value(f, "assigneeId"),
                });
              }}
            >
              {select(
                "Case",
                "caseId",
                data.cases.map((c: any) => ({
                  value: c.id,
                  label:
                    c.case_number +
                    (c.assigned_coordinator_id
                      ? " · Assigned"
                      : " · Unassigned"),
                })),
              )}
              {select(
                "Coordinator",
                "assigneeId",
                (data.staff || [])
                  .filter((s: any) =>
                    ["coordinator", "case_manager"].includes(s.role),
                  )
                  .map((s: any) => ({ value: s.id, label: s.full_name })),
              )}
              <button disabled={busy} className="editorial-button self-end">
                {t("Assign case")}
              </button>
            </form>
          </section>
          {actor.role === "admin" &&
            data.emailExceptions?.map((job: any) => (
              <section key={job.id} className="readiness-card">
                <h2>{t("Email delivery needs review")}</h2>
                <p>
                  {job.event} · {job.status} · {date(job.created_at)}
                </p>
                <p>
                  {t(
                    "Check the sender mailbox or delivery logs before deciding to retry. An uncertain delivery must not be resent automatically.",
                  )}
                </p>
                <form
                  className="readiness-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    await submit({
                      action: "resolve-email",
                      id: job.id,
                      status: value(f, "status"),
                      note: value(f, "note"),
                    });
                  }}
                >
                  {select("Verified outcome", "status", [
                    { value: "sent", label: "Confirmed delivered / accepted" },
                    { value: "pending", label: "Confirmed not sent — retry" },
                    { value: "skipped", label: "Do not send" },
                  ])}
                  {area("Verification evidence", "note")}
                  <button className="editorial-button" disabled={busy}>
                    {t("Record delivery decision")}
                  </button>
                </form>
              </section>
            ))}
          {data.unlinked?.map((w: any) => (
            <section key={w.event_id} className="readiness-card">
              <h2>{t("WhatsApp identity review")}</h2>
              <p>{w.phone}</p>
              <p>{w.message}</p>
              <form
                className="readiness-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  await submit({
                    action: "link-whatsapp",
                    eventId: w.event_id,
                    caseId: value(f, "caseId"),
                    note: value(f, "note"),
                    identityVerified: f.has("identityVerified"),
                  });
                }}
              >
                {select(
                  "Verified patient's case",
                  "caseId",
                  data.cases.map((c: any) => ({
                    value: c.id,
                    label: c.case_number,
                  })),
                )}
                {area("How was identity verified?", "note")}
                <label>
                  <input name="identityVerified" type="checkbox" required />{" "}
                  {t("I verified this sender's identity independently.")}
                </label>
                <button className="editorial-button" disabled={busy}>
                  {t("Link verified enquiry")}
                </button>
              </form>
            </section>
          ))}
          <section className="readiness-card">
            <h2>{t("Reported assistant answers")}</h2>
            {data.feedback?.length ? (
              data.feedback.map((f: any) => (
                <p key={f.id}>
                  {t(f.rating)} · {f.comment} · {date(f.created_at)}
                </p>
              ))
            ) : (
              <p>{t("No reported answers.")}</p>
            )}
          </section>
        </>
      )}
      {section === "intake" && (
        <form
          key={data.intake?.confirmed_at || "new"}
          className="readiness-card readiness-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await submit({
              action: "intake",
              patientName: value(f, "patientName"),
              dateOfBirth: value(f, "dateOfBirth"),
              allergies: value(f, "allergies"),
              medications: value(f, "medications"),
              history: value(f, "history"),
              emergencyContact: value(f, "emergencyContact"),
              guardianName: value(f, "guardianName"),
              guardianRelationship: value(f, "guardianRelationship"),
              guardianConfirmed: f.has("guardianConfirmed"),
              confirmed: f.has("confirmed"),
            });
          }}
        >
          {field(
            "Patient's full name",
            "patientName",
            "text",
            true,
            data.intake?.patient_name || actor.full_name,
          )}
          {field(
            "Date of birth (optional)",
            "dateOfBirth",
            "date",
            false,
            data.intake?.date_of_birth,
          )}
          {field(
            "Parent or guardian name (for a minor patient)",
            "guardianName",
            "text",
            false,
            data.intake?.guardian_name,
          )}
          {field(
            "Relationship to minor patient",
            "guardianRelationship",
            "text",
            false,
            data.intake?.guardian_relationship,
          )}
          <label className="readiness-wide">
            <input
              type="checkbox"
              name="guardianConfirmed"
              defaultChecked={data.intake?.guardian_confirmed}
            />{" "}
            {t("I am authorised to arrange care for this minor patient.")}
          </label>
          {area(
            "Allergies, including no known allergies",
            "allergies",
            data.intake?.allergies,
          )}
          {area(
            "Current medications and doses as prescribed",
            "medications",
            data.intake?.medications,
          )}
          {area(
            "Relevant medical history",
            "history",
            data.intake?.medical_history,
          )}
          {field(
            "Emergency contact (name and international phone)",
            "emergencyContact",
            "text",
            false,
            data.intake?.emergency_contact,
          )}
          <label className="readiness-wide">
            <input type="checkbox" name="confirmed" required />{" "}
            {t(
              "I confirm these details describe the patient and are accurate to my knowledge.",
            )}
          </label>
          <button className="editorial-button" disabled={busy}>
            {t("Save confirmed intake")}
          </button>
        </form>
      )}
      {section === "availability" && (
        <>
          <form
            className="readiness-card readiness-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                await submit({
                  action: "availability",
                  doctorId: value(f, "doctorId"),
                  kind: value(f, "kind"),
                  startsAt: localDateToUtc(value(f, "startsAt"), zone),
                  endsAt: localDateToUtc(value(f, "endsAt"), zone),
                  timezone: zone,
                });
              } catch (e) {
                setNotice((e as Error).message);
              }
            }}
          >
            {select(
              "Specialist",
              "doctorId",
              (data.doctors || []).map((d: any) => ({
                value: d.id,
                label: d.full_name,
              })),
            )}
            {select("Hours", "kind", [
              { value: "available", label: "Available for consultations" },
              { value: "blocked", label: "Time off / unavailable" },
            ])}
            <div className="readiness-label">
              <span>{t("Timezone")}</span>
              <div className="mt-2">
                <TimezoneSelect value={zone} onChange={setZone} />
              </div>
            </div>
            {field("Starts", "startsAt", "datetime-local", true)}
            {field("Ends", "endsAt", "datetime-local", true)}
            <button className="editorial-button self-end" disabled={busy}>
              {t("Save hours")}
            </button>
          </form>
          <div className="readiness-grid">
            {data.availability?.map((s: any) => (
              <section className="readiness-card" key={s.id}>
                <h2>
                  {
                    data.doctors?.find((d: any) => d.id === s.doctor_id)
                      ?.full_name
                  }
                </h2>
                <p>
                  {t(s.kind)} · {date(s.starts_at)} — {date(s.ends_at)}
                </p>
                <button
                  className="editorial-button-secondary mt-4"
                  disabled={busy}
                  onClick={() =>
                    setChange({
                      availability: s,
                      title: "Remove these hours?",
                      action: "remove-availability",
                    })
                  }
                >
                  {t("Remove hours")}
                </button>
              </section>
            ))}
          </div>
        </>
      )}
      {section === "caregivers" && (
        <>
          <form
            className="readiness-card readiness-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await submit({
                action: "delegate",
                caseId: value(f, "caseId"),
                email: value(f, "email"),
                scope: value(f, "scope"),
                expiresAt: new Date(
                  value(f, "expiresAt") + "T23:59:00",
                ).toISOString(),
                consent: f.has("consent"),
              });
            }}
          >
            {select(
              "Your case",
              "caseId",
              data.cases.map((c: any) => ({
                value: c.id,
                label: c.case_number,
              })),
            )}
            {field(
              "Caregiver's verified account email",
              "email",
              "email",
              true,
            )}
            {select("Access", "scope", [
              { value: "progress", label: "Case progress and next steps" },
              { value: "reports", label: "Progress and medical reports" },
            ])}
            {field("Access expires", "expiresAt", "date", true)}
            <label>
              <input type="checkbox" name="consent" required />{" "}
              {t(
                "I consent to this person viewing the selected information until expiry or revocation.",
              )}
            </label>
            <button className="editorial-button" disabled={busy}>
              {t("Grant family access")}
            </button>
          </form>
          {data.grants?.map((g: any) => (
            <section className="readiness-card" key={g.id}>
              <h2>
                {t(
                  g.patient_id === actor.id
                    ? "Access you granted"
                    : "A patient shared access with you",
                )}
              </h2>
              <p>
                {
                  data.people?.find(
                    (p: any) =>
                      p.id ===
                      (g.patient_id === actor.id
                        ? g.caregiver_id
                        : g.patient_id),
                  )?.full_name
                }{" "}
                · {t(g.scope)} · {date(g.expires_at)}{" "}
                {g.revoked_at && t("Revoked")}
              </p>
              {(g.patient_id===actor.id||(!g.revoked_at&&g.recovery_entry))&&<FamilyRecovery grant={g.id} owner={g.patient_id===actor.id}/>}
              {!g.revoked_at &&
                (g.patient_id === actor.id ? (
                  <button
                    className="editorial-button-secondary mt-3"
                    disabled={busy}
                    onClick={() =>
                      setChange({
                        grant: g,
                        title: "Revoke family access?",
                        action: "revoke-delegate",
                      })
                    }
                  >
                    {t("Revoke access")}
                  </button>
                ) : (
                  <button
                    className="editorial-button-secondary mt-3"
                    onClick={async () => {
                      try {
                        const r = await fetch("/api/caregiver?grant=" + g.id);
                        const b = await r.json();
                        if (!r.ok) throw Error(b.error);
                        setDelegated({ ...b, grant: g.id });
                      } catch (e) {
                        setNotice((e as Error).message);
                      }
                    }}
                  >
                    {t("Open shared case")}
                  </button>
                ))}
            </section>
          ))}
        </>
      )}
      {section === "sharing" && (
        <section className="readiness-card">
          <p>
            {t(
              "Access links expire shortly. Revoking a case report prevents new links; it cannot recall a downloaded copy.",
            )}
          </p>
          {data.events?.length ? (
            data.events.map((e: any) => (
              <div key={e.id} className="readiness-row">
                <span>
                  {t(e.action)} · {e.document_id.slice(0, 8)}
                </span>
                <span>{date(e.created_at)}</span>
                {e.case_id && (
                  <button
                    className="editorial-button-secondary"
                    onClick={() =>
                      setChange({
                        document: e,
                        title: "Stop sharing this case report?",
                        action: "revoke-report",
                      })
                    }
                  >
                    {t("Stop sharing")}
                  </button>
                )}
              </div>
            ))
          ) : (
            <p>{t("No report access recorded yet.")}</p>
          )}
        </section>
      )}
      {section === "team" && (
        <>
          <form
            className="readiness-card readiness-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await submit({
                action: "permission",
                userId: value(f, "userId"),
                capability: value(f, "capability"),
                active: true,
              });
            }}
          >
            {select(
              "Hospital staff member",
              "userId",
              (data.staff || []).map((s: any) => ({
                value: s.id,
                label: s.full_name + " · " + s.role,
              })),
            )}
            {select(
              "Permission",
              "capability",
              ["scheduling", "quotes", "billing", "clinical"].map((s) => ({
                value: s,
                label: s,
              })),
            )}
            <button className="editorial-button self-end" disabled={busy}>
              {t("Grant permission")}
            </button>
          </form>
          {data.permissions?.map((p: any) => (
            <div key={p.id} className="readiness-card readiness-row">
              <span>
                {data.staff?.find((s: any) => s.id === p.user_id)?.full_name} ·{" "}
                {t(p.capability)} · {t(p.is_active ? "Active" : "Inactive")}
              </span>
              {p.is_active && (
                <button
                  className="editorial-button-secondary"
                  onClick={() =>
                    void submit({
                      action: "permission",
                      userId: p.user_id,
                      capability: p.capability,
                      active: false,
                    })
                  }
                >
                  {t("Revoke")}
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {section === "finance" && (
        <section className="readiness-card">
          <h2>{t("Consultation transactions")}</h2>
          {data.payments?.length ? (
            data.payments.map((p: any) => (
              <div className="readiness-row" key={p.id}>
                <span>
                  {new Intl.NumberFormat(undefined, {
                    style: "currency",
                    currency: p.currency,
                  }).format(
                    p.amount /
                      10 **
                        new Intl.NumberFormat(undefined, {
                          style: "currency",
                          currency: p.currency,
                        }).resolvedOptions().maximumFractionDigits!,
                  )}{" "}
                  · {t(p.status)}
                </span>
                <a
                  className="editorial-button-secondary"
                  href={`/api/consultations/receipt?id=${p.consultation_id}`}
                  target="_blank"
                  rel="noopener"
                >
                  {t("Receipt / refund record")}
                </a>
              </div>
            ))
          ) : (
            <p>{t("No captured payments yet.")}</p>
          )}
        </section>
      )}
      {canCreate && (
        <section className="readiness-card">
          <header className="font-medium">
            {t(
              section === "care"
                ? "Add care action"
                : section === "support"
                  ? "Raise a support request"
                  : section === "credentials"
                    ? "Submit credential evidence"
                    : section === "finance"
                      ? "Record an obligation"
                      : "Request privacy review",
            )}
          </header>
          <form
            className="readiness-form mt-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              const kind = value(f, "kind") || createKind;
              const extra: any = {};
              if (kind === "obligation") {
                extra.amount = Number(value(f, "amount"));
                extra.currency = value(f, "currency").toUpperCase();
                extra.direction = value(f, "direction");
              }
              if (kind === "credential") {
                extra.evidenceUrl = value(f, "evidenceUrl");
                extra.registration = value(f, "registration");
              }
              try {
                const r = await submit({
                  action: "create",
                  kind,
                  title: value(f, "title"),
                  description: value(f, "description"),
                  caseId: value(f, "caseId") || undefined,
                  consultationId: value(f, "consultationId") || undefined,
                  dueAt: value(f, "dueAt")
                    ? localDateToUtc(value(f, "dueAt"), actor.timezone || "UTC")
                    : undefined,
                  priority: value(f, "priority") || "normal",
                  data: extra,
                });
                if (r) form.reset();
              } catch (e) {
                setNotice((e as Error).message);
              }
            }}
          >
            {section === "care" &&
              select(
                "Action type",
                "kind",
                ["task", "aftercare", "opinion"].map((k) => ({
                  value: k,
                  label: k,
                })),
              )}
            {field("Title", "title", "text", true)}
            {area("Details and requested outcome", "description")}
            {data.cases.length > 0 &&
              select(
                "Related case (optional)",
                "caseId",
                data.cases.map((c: any) => ({
                  value: c.id,
                  label: c.case_number,
                })),
                false,
              )}
            {section === "care" &&
              field("Related appointment ID (optional)", "consultationId")}
            {field(
              "Agreed due date (your timezone)",
              "dueAt",
              "datetime-local",
            )}
            {section === "support" &&
              select(
                "Priority",
                "priority",
                ["normal", "high", "urgent"].map((k) => ({
                  value: k,
                  label: k,
                })),
              )}
            {section === "finance" && (
              <>
                {field("Amount in currency units", "amount", "number", true)}
                {field("Currency code", "currency", "text", true, "INR")}
                {select("Direction", "direction", [
                  { value: "receivable", label: "Patient / customer owes" },
                  { value: "payable", label: "Provider / partner payable" },
                ])}
              </>
            )}
            {section === "credentials" && (
              <>
                {field(
                  "Registration / accreditation number",
                  "registration",
                  "text",
                  true,
                )}
                {field("Official verification URL", "evidenceUrl", "url", true)}
              </>
            )}
            <button className="editorial-button self-end" disabled={busy}>
              {t("Save request")}
            </button>
          </form>
        </section>
      )}
      {data.items?.length > 0 && (
        <>
          <div className="readiness-row">
            <h2 className="font-medium">
              {t(listTitle)} · {data.count}
            </h2>
            <label>
              {t("Filter")}{" "}
              <select
                className="editorial-field"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">{t("All")}</option>
                <option value="active">{t("Active")}</option>
                <option value="closed">{t("Closed")}</option>
              </select>
            </label>
          </div>
          <div className="readiness-grid">
            {data.items
              .filter(
                (w: any) =>
                  filter === "all" ||
                  (filter === "closed"
                    ? ended.includes(w.status)
                    : !ended.includes(w.status)),
              )
              .map((w: any) => (
                <article
                  className="readiness-card readiness-request-card"
                  key={w.id}
                >
                  <div className="readiness-row">
                    <span className="readiness-kind">
                      {t(w.kind.replaceAll("_", " "))}
                    </span>
                    <span className={`readiness-status status-${w.status}`}>
                      {t(w.status.replace(/_/g, " "))}
                    </span>
                  </div>
                  <h2 className="mt-4">{w.title}</h2>
                  <p className="whitespace-pre-wrap">{w.description}</p>
                  {w.kind==="partner_order"&&actor.role==="patient"&&["cancelled","declined","disputed"].includes(w.status)&&<Replacements id={w.id}/>}
                  {w.kind==="partner_order"&&w.status==="completed"&&["local_partner","patient"].includes(actor.role)&&<Receipt id={w.id} patient={actor.role==="patient"}/>}
                  {w.kind==="partner_order" && actor.role==="patient" && w.status==="completed" &&
                    (data.rated?.includes(w.id)?<p><UiCopy value="Rating submitted"/></p>:<JourneyForm order={w.id} patient/>)}
                  {w.kind === "partner_order" && w.data?.quoteTerms && <p><UiCopy value="Quote terms ·"/> {w.data.quoteTerms}</p>}
                  {w.kind === "partner_order" && ["patient","local_partner"].includes(actor.role) &&
                    ["accepted","in_progress","completed","disputed","resolved","cancelled"].includes(w.status) &&
                    <ServiceSchedule mode="read" role={actor.role} order={w.id} active={["accepted","in_progress"].includes(w.status)}/>}
                  {w.kind === "partner_order" &&
                    data.contacts?.find((p: any) => p.id === w.owner_id) && (
                      <p>
                        {
                          data.contacts.find((p: any) => p.id === w.owner_id)
                            .full_name
                        }
                        <br />
                        {
                          data.contacts.find((p: any) => p.id === w.owner_id)
                            .email
                        }
                        <br />
                        {
                          data.contacts.find((p: any) => p.id === w.owner_id)
                            .phone
                        }
                      </p>
                    )}
                  <dl className="readiness-facts">
                    <dt>{t("Due")}</dt>
                    <dd>{date(w.due_at)}</dd>
                    <dt>{t("Owner")}</dt>
                    <dd>
                      {data.staff?.find((s: any) => s.id === w.assignee_id)
                        ?.full_name ||
                        t(
                          w.assignee_id
                            ? "Assigned care team"
                            : "Awaiting assignment",
                        )}
                    </dd>
                    {w.data?.amount && (
                      <>
                        <dt>{t("Amount")}</dt>
                        <dd>
                          {w.data.amount} {w.data.currency}
                        </dd>
                      </>
                    )}
                  </dl>
                  <div className="readiness-actions">
                    <button
                      className="editorial-button"
                      onClick={() =>
                        void open(w.id).catch((e) => setNotice(e.message))
                      }
                    >
                      {t("Details & replies")}
                    </button>
                    {actions(w).map((s) => (
                      <button
                        key={s}
                        className={`editorial-button-secondary ${["cancelled", "rejected"].includes(s) ? "editorial-button-danger" : ""}`}
                        disabled={busy}
                        onClick={() =>
                          setChange({
                            item: w,
                            status: s,
                            title: actionLabel(s),
                            action: "transition",
                          })
                        }
                      >
                        {t(actionLabel(s))}
                      </button>
                    ))}
                    {ops && !ended.includes(w.status) && (
                      <button
                        className="editorial-button-secondary"
                        onClick={() =>
                          setChange({
                            item: w,
                            title: "Assign owner",
                            action: "assign",
                          })
                        }
                      >
                        {t("Assign owner")}
                      </button>
                    )}
                    {reviewer &&
                      w.kind === "privacy" &&
                      w.status === "ready" && (
                        <button
                          className="editorial-button-secondary"
                          onClick={() =>
                            setChange({
                              item: w,
                              title: "Execute approved privacy request",
                              action: "execute-privacy",
                            })
                          }
                        >
                          {t("Execute approved request")}
                        </button>
                      )}
                  </div>
                </article>
              ))}
          </div>
        </>
      )}
      {data.items?.length === 0 &&
        [
          "care",
          "support",
          "credentials",
          "privacy",
          "services",
          "operations",
          "finance",
        ].includes(section) && (
          <div className="workspace-empty">
            <h2>{t("No requests or actions yet")}</h2>
            <p>
              {t(
                section === "support"
                  ? "Use the form above to contact your care team. Your requests and replies will appear here."
                  : "New requests and updates will appear here when they are added.",
              )}
            </p>
          </div>
        )}
      {data.items?.length > 0 &&
        data.items.filter(
          (w: any) =>
            filter === "all" ||
            (filter === "closed"
              ? ended.includes(w.status)
              : !ended.includes(w.status)),
        ).length === 0 && (
          <div className="workspace-empty">
            {t("No requests match this filter.")}
          </div>
        )}
      {data.count > 30 && (
        <div className="readiness-actions">
          <button
            className="editorial-button-secondary"
            disabled={!page || busy}
            onClick={() => setPage(page - 1)}
          >
            {t("Previous")}
          </button>
          <span>{page + 1}</span>
          <button
            className="editorial-button-secondary"
            disabled={(page + 1) * 30 >= data.count || busy}
            onClick={() => setPage(page + 1)}
          >
            {t("Next")}
          </button>
        </div>
      )}
      <EditorialDialog
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.item?.title || t("Request details")}
      >
        <div className="space-y-5">
          <p>{detail?.item?.description}</p>
          {detail?.item?.kind === "partner_order" && ["patient","local_partner"].includes(actor.role) &&
            ["accepted","in_progress","completed","disputed","resolved","cancelled"].includes(detail.item.status) &&
            <ServiceSchedule mode="read" role={actor.role} order={detail.item.id} active={["accepted","in_progress"].includes(detail.item.status)}/>}
          {detail?.events?.map((e: any) => (
            <div className="readiness-card" key={e.id}>
              <p className="text-sm">
                {date(e.created_at)} · {t(e.to_status)}
              </p>
              <p className="whitespace-pre-wrap">{e.note}</p>
            </div>
          ))}
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const r = await submit({
                action: "comment",
                id: detail.item.id,
                version: detail.item.version,
                note: value(new FormData(form), "note"),
              });
              if (r) form.reset();
            }}
          >
            {area("Reply or update", "note")}
            <button className="editorial-button" disabled={busy}>
              {t("Send update")}
            </button>
          </form>
        </div>
      </EditorialDialog>
      <EditorialDialog
        open={!!change}
        onClose={() => setChange(null)}
        title={t(change?.title || "Update request")}
      >
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            let r: any;
            if (change.action === "remove-availability")
              r = await submit({
                action: change.action,
                id: change.availability.id,
                doctorId: change.availability.doctor_id,
              });
            else if (change.action === "revoke-delegate")
              r = await submit({ action: change.action, id: change.grant.id });
            else if (
              change.action === "revoke-report" ||
              change.action === "execute-privacy"
            ) {
              try {
                const res = await fetch(
                  change.action === "revoke-report"
                    ? "/api/workspace/documents"
                    : "/api/workspace/privacy",
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      id: change.document?.document_id || change.item?.id,
                      note: value(f, "note"),
                      version: change.item?.version,
                      confirm: value(f, "confirmation"),
                    }),
                  },
                );
                r = await res.json();
                if (!res.ok) throw Error(r.error);
                setNotice(r.message || "Saved.");
                await load();
              } catch (e) {
                setNotice((e as Error).message);
                r = null;
              }
            } else
              r = await submit({
                action: change.action,
                id: change.item.id,
                version: change.item.version,
                status: change.status,
                note: value(f, "note"),
                assigneeId: value(f, "assigneeId") || undefined,
                data: {
                  amount: Number(value(f, "amount")),
                  currency: value(f, "currency"),
                  evidence: value(f, "evidence"),
                  evidenceUrl: value(f, "evidenceUrl"),
                  expiresAt: value(f, "expiresAt")
                    ? new Date(
                        value(f, "expiresAt") + "T23:59:00Z",
                      ).toISOString()
                    : undefined,
                },
              });
            if (r) setChange(null);
          }}
        >
          <p>
            {t(
              "Review the details before confirming. Your action is recorded in the request history.",
            )}
          </p>
          {area("Reason / response", "note")}
          {change?.action === "assign" &&
            select(
              "Responsible staff",
              "assigneeId",
              (data.staff || []).map((s: any) => ({
                value: s.id,
                label: s.full_name + " · " + s.role,
              })),
            )}
          {change?.status === "quoted" && (
            <>
              {field("Quote amount", "amount", "number", true)}
              {field("Currency code", "currency", "text", true, "INR")}
            </>
          )}
          {change?.status === "settled" &&
            field("External settlement reference", "evidence", "text", true)}
          {change?.status === "verified" && (
            <>
              {field("Official evidence URL", "evidenceUrl", "url", true)}
              {field("Verification expires", "expiresAt", "date", true)}
            </>
          )}
          {change?.action === "execute-privacy" && (
            <>
              <p>
                {t(
                  "Personal vault files will be deleted. Records needed for active care, payments or a documented retention hold must be resolved first. This action cannot be undone.",
                )}
              </p>
              {field(
                "Type DELETE PERSONAL VAULT to confirm",
                "confirmation",
                "text",
                true,
              )}
            </>
          )}
          <button className="editorial-button" disabled={busy}>
            {t("Confirm")}
          </button>
        </form>
      </EditorialDialog>
      <EditorialDialog
        open={!!delegated}
        onClose={() => setDelegated(null)}
        title={t("Shared care progress")}
      >
        <div className="space-y-4">
          <p>
            {delegated?.case?.case_number} · {delegated?.case?.stage}
          </p>
          {delegated?.tasks&&<div className="rounded-2xl bg-[#F4F5F4] p-4">
            <p>{t(String("Completed tasks"))} · {delegated.tasks.filter((v:any)=>v.status==="completed").length}/{delegated.tasks.length}</p>
            <progress className="w-full accent-[#0B5C4C]" max={delegated.tasks.length||1} value={delegated.tasks.filter((v:any)=>v.status==="completed").length}/>
            {["Upcoming","Closed"].map((heading,index)=><section key={heading} className="mt-4">
             <h3 className="font-medium text-[#0B5C4C]">{t(heading)}</h3>
             {delegated.tasks.filter((v:any)=>Number(["completed","cancelled","closed","declined"].includes(v.status))===index).sort((a:any,b:any)=>String(a.due_at||"z").localeCompare(b.due_at||"z")).map((w:any)=><p className="border-t py-2" key={w.id}>{w.title} · {w.status} {w.due_at&&new Date(w.due_at).toLocaleDateString()}</p>)}
            </section>)}
          </div>}
          {delegated?.documents?.map((d: any) => (
            <a
              className="block text-[#0b5c4c]"
              key={d.id}
              href={`/api/caregiver?grant=${delegated.grant}&document=${d.id}`}
              target="_blank"
              rel="noopener"
            >
              {d.file_name}
            </a>
          ))}
        </div>
      </EditorialDialog>
    </div>
  );
}
