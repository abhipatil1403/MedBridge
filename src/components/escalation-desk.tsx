"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/workspace-link";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { EditorialDialog } from "./editorial-dialog";
import { AssistantMessage } from "./assistant-message";
export function EscalationDesk({ caseId }: { caseId?: string }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [items, setItems] = useState<any[]>([]),
    [selected, setSelected] = useState<any>(null),
    [reply, setReply] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [drafts, setDrafts] = useState<any[]>([]),
    [summary, setSummary] = useState("");
  const known = useRef<Set<string> | null>(null);
  const load = useCallback(async () => {
    setError("");
    const r = await fetch(
      "/api/ai/escalations" + (caseId ? "?caseId=" + caseId : ""),
      { cache: "no-store" },
    );
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    setItems(d.escalations);
    if (known.current) {
      const next = d.escalations.find((e: any) => !known.current!.has(e.id));
      if (next) void open(next.id);
    }
    known.current = new Set(d.escalations.map((e: any) => e.id));
  }, [caseId]);
  useEffect(() => {
    void load().catch((e) => setError(e.message));
  }, [load]);
  useRealtimeSync(
    ["escalations"],
    () => void load().catch((e) => setError(e.message)),
  );
  async function open(id: string) {
    setError("");
    try {
      const r = await fetch("/api/ai/escalations?id=" + id, {
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setSelected(d.escalations[0]);
      setReply("");
      setDrafts([]);
      setSummary("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function action(resolve = false) {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/ai/escalations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, reply, resolve }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setSelected({ ...selected, status: d.status });
      setReply("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="handoff-desk">
      <header>
        <div>
          <h2><UiCopy value="Care team requests"/></h2>
          <p><UiCopy value="Conversations that need a coordinator’s help."/></p>
        </div>
        <span>
          {known.current ? `${items.length} pending` : uiLabel("Loading requests…")}
        </span>
      </header>
      {error && (
        <FeedbackMessage className="ai-inline-error" role="alert">
          {error}
        </FeedbackMessage>
      )}
      {!known.current ? (
        error ? (
          <button
            className="editorial-button-secondary"
            onClick={() => void load().catch((e) => setError(e.message))}
          >
            <UiCopy value="Try again"/>
          </button>
        ) : (
          <p role="status" className="ai-small">
            <UiCopy value="Loading care team requests…"/>
          </p>
        )
      ) : !items.length ? (
        <p className="ai-small">
          <UiCopy value="No pending requests. New patient handoffs will appear here."/>
        </p>
      ) : (
        <div className="handoff-queue">
          {items.map((e) => (
            <button key={e.id} onClick={() => void open(e.id)}>
              <span>
                <strong>{e.patient_name}</strong>
                <small>{e.escalation_reason}</small>
              </span>
              <span>
                {e.status === "claimed" ? uiLabel("In progress") : uiLabel("Needs review")}
                <small>{new Date(e.created_at).toLocaleString()}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <EditorialDialog
        open={!!selected}
        onClose={() => !busy && setSelected(null)}
        title="Coordinator handoff"
        wide
        busy={busy}
      >
        {selected && (
          <div className="handoff-detail">
            <div>
              {error && (
                <FeedbackMessage
                  role="alert"
                  className="ai-inline-error"
                >
                  {error}
                </FeedbackMessage>
              )}
              <h3>{selected.patient_name}</h3>
              <p className="ai-small">
                {selected.country || "Country not provided"} ·{" "}
                {selected.language || "Language not provided"} ·{" "}
                {selected.status}
              </p>
              <p className="mt-4 text-sm">{selected.escalation_reason}</p>
              <div className="mt-5 whitespace-pre-wrap rounded-xl border border-slate-200/80 p-4 text-sm leading-7">
                {selected.ai_summary}
              </div>
              <div className="my-5 flex flex-wrap gap-3">
                <button
                  className="editorial-button"
                  disabled={busy || selected.status === "resolved"}
                  onClick={() => void action()}
                >
                  {busy ? uiLabel("Saving…") : uiLabel("Claim request")}
                </button>
                <Link
                  className="editorial-button-secondary"
                  href={`/ops/cases/${selected.case_id}`}
                >
                  <UiCopy value="Open case"/> <ActionArrow />
                </Link>
                <button
                  disabled={busy || selected.status === "resolved"}
                  className="editorial-button-secondary"
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const r = await fetch("/api/ai/orchestrate-case", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          caseId: selected.case_id,
                          action: "synthesize",
                        }),
                      });
                      const d = await r.json();
                      if (!r.ok) throw Error(d.error);
                      setSummary(d.clinical_synthesis);
                      setDrafts(d.staged_rfqs);
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <UiCopy value="Prepare hospital requests"/>
                </button>
              </div>
              {summary && (
                <div className="mb-4 rounded-xl border border-slate-200/80 p-4">
                  <AssistantMessage content={summary} />
                  {drafts.map((d) => (
                    <p className="mt-3 text-sm" key={d.hospitalId}>
                      {d.hospitalName} · {d.city}
                      {!d.portalAvailable && (
                        <span className="ml-2 text-amber-700">
                          <UiCopy value="No active hospital portal account; contact this hospital directly."/>
                        </span>
                      )}
                    </p>
                  ))}
                  <button
                    className="editorial-button mt-4"
                    disabled={busy || !drafts.some((d) => d.portalAvailable)}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const r = await fetch("/api/ai/orchestrate-case", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            caseId: selected.case_id,
                            action: "dispatch",
                            selectedRfqs: drafts.filter(
                              (d) => d.portalAvailable,
                            ),
                          }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw Error(d.error);
                        setDrafts([]);
                        setSummary(
                          "Hospital quote requests were sent. Follow replies in the case workspace.",
                        );
                      } catch (e) {
                        setError((e as Error).message);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <UiCopy value="Send requests to connected hospitals"/>
                  </button>
                </div>
              )}
              <label className="block text-sm">
                <UiCopy value="Reply to patient"/>
                <textarea
                  className="editorial-field mt-2"
                  rows={4}
                  maxLength={10000}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={uiLabel("Write your next step or questions…")}
                />
              </label>
              <div className="mt-4 flex gap-3">
                <button
                  className="editorial-button"
                  disabled={
                    busy || !reply.trim() || selected.status === "resolved"
                  }
                  onClick={() => void action()}
                >
                  Claim & send reply
                </button>
                <button
                  className="editorial-button-secondary"
                  disabled={busy || selected.status === "resolved"}
                  onClick={() => void action(true)}
                >
                  <UiCopy value="Resolve request"/>
                </button>
              </div>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-medium">
                <UiCopy value="Conversation shared by the patient"/>
              </h4>
              <div className="handoff-transcript">
                {(selected.chat_transcript || []).map((m: any, i: number) => (
                  <article key={i}>
                    <p className="ai-small">
                      {m.role === "user" ? uiLabel("Patient") : uiLabel("Assistant")}
                      {m.source === "browser_import"
                        ? " · saved browser message (original date unknown)"
                        : ""}
                    </p>
                    <AssistantMessage
                      content={
                        m.content +
                        (m.cards || [])
                          .filter((c: any) => c.type === "document" && c.text)
                          .map((c: any) => "\n\n" + c.name + "\n" + c.text)
                          .join("")
                      }
                    />
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </EditorialDialog>
    </section>
  );
}
