"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
export function ProviderCheckins({ messages }: { messages: any[] }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState("");
  async function reply(caseId: string) {
    setBusy(caseId);
    setFeedback("");
    try {
      const r = await fetch("/api/cases/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, text: notes[caseId] }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Reply was not sent.");
      setNotes((n) => ({ ...n, [caseId]: "" }));
      setFeedback("Reply saved to the patient's case messages.");
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Reply was not sent.");
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div>
        <h3 className="text-lg font-medium"><UiCopy value="Patient recovery updates"/></h3>
        <p className="text-sm text-slate-500 mt-1">
          <UiCopy value="Updates from patients with an accepted plan at your hospital."/>
        </p>
      </div>
      {feedback && (
        <FeedbackMessage role="status" className="text-sm text-[#0B5C4C]">
          {feedback}
        </FeedbackMessage>
      )}
      {messages.length ? (
        messages.map((m) => (
          <article
            key={m.id}
            className="border-t border-slate-200 pt-4 space-y-3"
          >
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <strong>{m.case?.case_number}</strong>
              <time className="text-slate-500">
                {new Date(m.created_at).toLocaleString()}
              </time>
            </div>
            <p className="text-sm whitespace-pre-wrap">{m.message_text}</p>
            <label className="block text-sm">
              <UiCopy value="Reply to patient"/>
              <textarea
                className="editorial-field mt-2"
                maxLength={10000}
                value={notes[m.case_id] || ""}
                onChange={(e) =>
                  setNotes({ ...notes, [m.case_id]: e.target.value })
                }
              />
            </label>
            <button
              onClick={() => reply(m.case_id)}
              disabled={!!busy || !notes[m.case_id]?.trim()}
              className="editorial-button disabled:opacity-50"
            >
              {busy === m.case_id ? uiLabel("Sending…") : uiLabel("Send reply")}
            </button>
          </article>
        ))
      ) : (
        <p className="text-sm text-slate-500">
          <UiCopy value="No recovery check-ins received yet."/>
        </p>
      )}
    </section>
  );
}
