"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useCallback, useEffect, useState } from "react";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function RecoveryCheckins({
  caseId,
  eligible,
}: {
  caseId: string;
  eligible: boolean;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [rows, setRows] = useState<any[]>([]),
    [date, setDate] = useState(""),
    [id, setId] = useState(""),
    [notes, setNotes] = useState(""),
    [labs, setLabs] = useState<any[]>([]),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const r = await fetch("/api/ai/recovery?caseId=" + caseId);
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    setRows(d.checkins);
    if (d.checkins[0]) setDate(d.checkins[0].treatment_date);
  }, [caseId]);
  useEffect(() => {
    void load().catch((e) => setNotice(e.message));
  }, [load]);
  useRealtimeSync(
    ["recovery_checkins"],
    () => void load().catch((e) => setNotice(e.message)),
  );
  async function post(body: any) {
    setBusy(true);
    setNotice("");
    try {
      const r = await fetch("/api/ai/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setNotice(
        d.review_requested
          ? "Your check-in was saved and sent to the care team for clinician review."
          : "Your recovery record has been updated.",
      );
      setId("");
      setNotes("");
      setLabs([]);
      setReview(false);
      await load();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
      <h3 className="text-xl font-medium tracking-tight">
        <UiCopy value="Your recovery, over time"/>
      </h3>
      <p className="mt-2 text-sm leading-7 text-slate-500">
        <UiCopy value="Share updates at 7, 30, 90, 180 and 365 days, then annually. Your workspace stays available for future check-ins. This is care coordination; contact your treating clinician for medical advice."/>
      </p>
      {!eligible ? (
        <p className="mt-5 text-sm text-slate-500">
          <UiCopy value="Set up your recovery schedule after treatment begins."/>
        </p>
      ) : (
        <>
          <form
            className="my-6 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void post({ action: "schedule", caseId, date });
            }}
          >
            <label className="text-sm">
              <UiCopy value="Treatment date"/>
              <input
                required
                className="editorial-field mt-2"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <button className="editorial-button" disabled={busy || !date}>
              {rows.length ? uiLabel("Update schedule") : uiLabel("Set up check-ins")}
            </button>
          </form>
          {rows.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r) => (
                <article
                  key={r.id}
                  className="rounded-xl border border-slate-200/80 p-4"
                >
                  <p className="text-sm font-medium">
                    {r.milestone_days >= 365
                      ? `Year ${Math.floor(r.milestone_days / 365)} check-in`
                      : `Day ${r.milestone_days}`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(r.due_on).toLocaleDateString()} ·{" "}
                    {r.status === "pending"
                      ? uiLabel("Upcoming")
                      : r.status === "review_requested"
                        ? "Care team review requested"
                        : "Saved"}
                  </p>
                  {r.status === "pending" ? (
                    <button
                      disabled={busy}
                      className="mt-3 text-sm text-[#0B5C4C]"
                      onClick={() => setId(r.id)}
                    >
                      <UiCopy value="Share update"/> <ActionArrow />
                    </button>
                  ) : (
                    r.notes && (
                      <section className="mt-3 text-xs text-slate-600">
                        <header><UiCopy value="Your update"/></header>
                        <p className="mt-2 whitespace-pre-wrap leading-6">
                          {r.notes}
                        </p>
                        {r.review_reason && (
                          <p className="mt-2">{r.review_reason}</p>
                        )}
                      </section>
                    )
                  )}
                </article>
              ))}
            </div>
          )}
          {id && (
            <form
              className="mt-6 space-y-4 border-t border-slate-200/80 pt-6"
              onSubmit={(e) => {
                e.preventDefault();
                void post({
                  id,
                  notes,
                  labValues: labs.map((l) => ({
                    ...l,
                    value: Number(l.value),
                  })),
                  requestReview: review,
                });
              }}
            >
              <label className="block text-sm">
                <UiCopy value="How are you feeling?"/>
                <textarea
                  className="editorial-field mt-2"
                  required
                  rows={4}
                  maxLength={6000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <div>
                <p className="text-sm">
                  <UiCopy value="Measurements from your report (optional)"/>
                </p>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  <UiCopy value="Use the same measurement name and unit as your earlier check-in. Changes of 20% or more are sent for human review, without classifying the result as normal or abnormal."/>
                </p>
                {labs.map((l, i) => (
                  <div
                    className="mt-3 grid grid-cols-[1fr_100px_80px_28px] gap-2"
                    key={i}
                  >
                    {["metric", "value", "unit"].map((k) => (
                      <input
                        aria-label={k}
                        key={k}
                        className="editorial-field"
                        required={k !== "unit"}
                        placeholder={
                          k === "metric"
                            ? "Measurement"
                            : k === "value"
                              ? "Value"
                              : "Unit"
                        }
                        type={k === "value" ? "number" : "text"}
                        step="any"
                        value={l[k]}
                        onChange={(e) =>
                          setLabs((all) =>
                            all.map((a, j) =>
                              j === i ? { ...a, [k]: e.target.value } : a,
                            ),
                          )
                        }
                      />
                    ))}
                    <button
                      type="button"
                      aria-label={uiLabel("Remove measurement")}
                      onClick={() =>
                        setLabs((all) => all.filter((_, j) => j !== i))
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={labs.length >= 20}
                  className="mt-3 text-sm text-[#0B5C4C]"
                  onClick={() =>
                    setLabs((all) => [
                      ...all,
                      { metric: "", value: "", unit: "" },
                    ])
                  }
                >
                  <UiCopy value="+ Add measurement"/>
                </button>
              </div>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={review}
                  onChange={(e) => setReview(e.target.checked)}
                />
                <UiCopy value="I’d like the care team to arrange a clinician review."/>
              </label>
              <div className="flex gap-3">
                <button className="editorial-button" disabled={busy}>
                  {busy ? uiLabel("Saving…") : uiLabel("Save check-in")}
                </button>
                <button type="button" disabled={busy} onClick={() => setId("")}>
                  <UiCopy value="Cancel"/>
                </button>
              </div>
            </form>
          )}
        </>
      )}
      {notice && (
        <FeedbackMessage
          role="status"
          className="mt-5 rounded-xl border border-slate-200/80 p-4 text-sm text-slate-600"
        >
          {notice}
        </FeedbackMessage>
      )}
    </section>
  );
}
