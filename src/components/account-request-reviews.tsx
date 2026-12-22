"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function AccountRequestReviews({ entries }: { entries: any[] }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  async function review(id: string, status: string) {
    if (busy) return;
    setBusy(id);
    setError("");
    try {
      const r = await fetch("/api/compliance/account-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id, status, notes: notes[id] || "" }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Could not save the review.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the review.");
    } finally {
      setBusy("");
    }
  }
  const requests = entries.filter(
    (e) => e.action === "dpdp_deletion_requested",
  );
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-medium">Account & privacy requests</h2>
        <p className="text-sm text-slate-500 mt-2">
          <UiCopy value="Review requests, record follow-up and notify the patient. Closing a request records your decision; it does not erase records."/>
        </p>
      </div>
      {error && (
        <FeedbackMessage role="alert" className="text-sm text-rose-700">
          {error}
        </FeedbackMessage>
      )}
      {requests.length ? (
        requests.map((r) => {
          const updates = entries.filter(
            (e) =>
              e.action === "account_request_reviewed" &&
              e.metadata?.request_id === r.id,
          );
          const latest = updates[0];
          return (
            <article
              key={r.id}
              className="rounded-xl border border-slate-200 p-5 space-y-4"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="font-medium">
                    {r.patient_name || "Patient account request"}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    <UiCopy value="Reference"/> {r.id.slice(0, 8)} ·{" "}
                    {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
                <span className="text-sm capitalize text-[#0B5C4C]">
                  {latest?.metadata?.status?.replaceAll("_", " ") ||
                    "Awaiting review"}
                </span>
              </div>
              {r.metadata?.reason && (
                <p className="text-sm">{r.metadata.reason}</p>
              )}
              {latest && (
                <p className="text-sm text-slate-600">
                  <UiCopy value="Latest note:"/> {latest.metadata.notes}
                </p>
              )}
              <label className="block text-sm">
                <UiCopy value="Review note"/>
                <textarea
                  className="editorial-field mt-2"
                  value={notes[r.id] || ""}
                  onChange={(e) =>
                    setNotes({ ...notes, [r.id]: e.target.value })
                  }
                  minLength={5}
                  maxLength={2000}
                  placeholder={uiLabel("Explain the next step or outcome for the patient.")}
                />
              </label>
              <div className="flex flex-wrap gap-3">
                {[
                  ["reviewing", "Start review"],
                  ["needs_information", "Request information"],
                  ["closed", "Close request"],
                ].map(([status, label]) => (
                  <button
                    key={status}
                    disabled={!!busy || !(notes[r.id]?.trim().length >= 5)}
                    onClick={() => review(r.id, status)}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm disabled:opacity-50"
                  >
                    {busy === r.id ? uiLabel("Saving…") : label}
                  </button>
                ))}
              </div>
              <section className="text-sm text-slate-500">
                <header><UiCopy value="Review history ("/>{updates.length})</header>
                {updates.map((u) => (
                  <p key={u.id} className="mt-3">
                    {new Date(u.created_at).toLocaleString()} ·{" "}
                    {u.metadata.status.replaceAll("_", " ")} ·{" "}
                    {u.metadata.notes}
                  </p>
                ))}
              </section>
            </article>
          );
        })
      ) : (
        <div className="workspace-empty">
          <UiCopy value="No account requests have been submitted."/>
        </div>
      )}
    </section>
  );
}
