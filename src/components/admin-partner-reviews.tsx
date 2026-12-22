"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { confirmAction } from "@/components/confirmation-provider";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { EditorialDialog } from "./editorial-dialog";
import { responseJson } from "@/lib/http-response";
import { HospitalLink } from "./service-schedule";
export function AdminPartnerReviews({ initial, hospitals }: { initial: any; hospitals: {id:string;name:string;city:string}[] }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [data, setData] = useState(initial),
    [selected, setSelected] = useState<any>(null),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [tab, setTab] = useState("businesses"),
    [filter, setFilter] = useState("pending");
  async function action(path: string, body: any) {
    if (busy) return;
    const rejecting = body.status === "rejected";
    if (
      !(await confirmAction({
        title: rejecting
          ? "Reject this partner submission?"
          : "Approve this partner submission?",
        message: rejecting
          ? "The submission will be rejected and will not be published. Verify your review note before continuing."
          : "Approving a listing makes its services, rates and offer terms eligible for public display. Confirm that you have reviewed this submission.",
        label: rejecting ? "Reject submission" : "Confirm approval",
        danger: rejecting,
      }))
    )
      return;
    setBusy(true);
    setError("");
    try {
      await responseJson(
        await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      setData(
        await responseJson(
          await fetch("/api/partners?mode=admin", { cache: "no-store" }),
        ),
      );
      setSelected(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const shown = (data[tab] || []).filter(
    (r: any) => !filter || r.status === filter,
  );
  return (
    <section className="space-y-6">
      <p className="max-w-3xl text-sm leading-7 text-slate-500">
        <UiCopy value="Review business applications, service descriptions, rates and coupon terms before publication. A service is visible only when its business and listing are approved and the partner has made it available."/>
      </p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-4">
          {["businesses", "listings"].map((t) => (
            <button
              key={t}
              className={
                "text-sm " +
                (tab === t ? "font-medium text-[#0b5c4c]" : "text-slate-500")
              }
              onClick={() => setTab(t)}
            >
              {t === "businesses"
                ? uiLabel("Business applications")
                : "Service listings & offers"}
            </button>
          ))}
        </div>
        <select
          className="editorial-field !w-auto"
          aria-label={uiLabel("Review status")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {["pending", "approved", "rejected"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && !selected && (
        <FeedbackMessage role="alert" className="text-sm text-rose-700">
          {error}
        </FeedbackMessage>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {shown.map((r: any) => (
          <article
            key={r.id}
            className="space-y-3 rounded-2xl border border-slate-200 p-5"
          >
            <div className="flex justify-between gap-3">
              <h2 className="text-xl font-medium">{r.name || r.title}</h2>
              <span className="text-xs text-[#0b5c4c]">{r.status}</span>
            </div>
            <p className="text-sm text-slate-500">
              {r.service_type || r.category} · {r.city}, {r.country}
            </p>
            {r.business && (
              <p className="text-sm">
                <UiCopy value="Business:"/> {r.business.name} · {r.business.status}
              </p>
            )}
            <p className="text-sm leading-7 text-slate-600">{r.description}</p>
            {r.service_type === "Hospital" && r.status === "approved" &&
              (r.verified_hospital_id ? <p><UiCopy value="Linked to"/> {hospitals.find(h=>h.id===r.verified_hospital_id)?.name || "hospital"}</p>
                : <HospitalLink business={r.id} hospitals={hospitals}/>)}
            <button
              className="editorial-button-outline"
              onClick={() => {
                setSelected({ ...r, kind: tab });
                setNote(r.review_note || "");
                setError("");
              }}
            >
              View full details & review
            </button>
          </article>
        ))}
      </div>
      {!shown.length && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-7 text-sm text-slate-500">
          <UiCopy value="No matching partner reviews."/>
        </p>
      )}
      <EditorialDialog
        open={!!selected}
        onClose={() => !busy && setSelected(null)}
        title={selected?.name || selected?.title || "Partner review"}
        busy={busy}
        wide
      >
        {selected && (
          <div className="space-y-5">
            <dl className="divide-y divide-slate-200">
              {Object.entries(selected)
                .filter(
                  ([key]) =>
                    ![
                      "id",
                      "owner_id",
                      "application_id",
                      "business_id",
                      "reviewed_by",
                      "kind",
                      "business",
                    ].includes(key),
                )
                .map(([key, value]) => (
                  <div
                    key={key}
                    className="grid gap-2 py-3 sm:grid-cols-[160px_1fr]"
                  >
                    <dt className="text-sm text-slate-500">
                      {key.replaceAll("_", " ")}
                    </dt>
                    <dd className="break-words whitespace-pre-wrap text-sm">
                      {String(value ?? "Not provided")}
                    </dd>
                  </div>
                ))}
            </dl>
            {selected.kind === "listings" && (
              <label className="block text-sm">
                <UiCopy value="Review note"/>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="editorial-field mt-2"
                />
              </label>
            )}
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700"
              >
                {error}
              </FeedbackMessage>
            )}
            <div className="flex gap-4">
              <button
                className="editorial-button"
                disabled={
                  busy ||
                  (selected.kind === "businesses" &&
                    selected.status !== "pending")
                }
                onClick={() =>
                  void action(
                    selected.kind === "businesses"
                      ? "/api/admin/application"
                      : "/api/partners",
                    selected.kind === "businesses"
                      ? {
                          applicationId: selected.application_id,
                          status: "approved",
                        }
                      : {
                          action: "review-listing",
                          id: selected.id,
                          status: "approved",
                          note,
                        },
                  )
                }
              >
                <UiCopy value="Approve"/>
                {selected.kind === "listings" ? " & publish" : " business"}
              </button>
              <button
                className="text-sm text-rose-700"
                disabled={
                  busy ||
                  (selected.kind === "businesses" &&
                    selected.status !== "pending")
                }
                onClick={() =>
                  void action(
                    selected.kind === "businesses"
                      ? "/api/admin/application"
                      : "/api/partners",
                    selected.kind === "businesses"
                      ? {
                          applicationId: selected.application_id,
                          status: "rejected",
                        }
                      : {
                          action: "review-listing",
                          id: selected.id,
                          status: "rejected",
                          note,
                        },
                  )
                }
              >
                <UiCopy value="Reject"/>
              </button>
            </div>
          </div>
        )}
      </EditorialDialog>
    </section>
  );
}
