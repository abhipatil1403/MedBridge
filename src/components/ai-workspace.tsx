"use client";

import {SavedFields} from "./journey-extension";
import {coordinate} from "@/lib/coordination-client";
import type {Step} from "@/lib/plan-progress";
import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { AssistantFeedback } from "./assistant-feedback";
import { importBrowserChats } from "@/lib/import-browser-chats";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Square,
  Trash2,
  Pencil,
  Check,
  ExternalLink,
  UserRound,
  ChevronDown,
  X,
} from "@/components/ui-icons";
import { useLanguage } from "@/context/language-context";
import { useCurrency } from "@/context/currency-context";
import { CurrencySelector } from "./currency-selector";
import { LanguageSelector } from "./language-selector";
import { AssistantMessage } from "./assistant-message";
import { AssistantMark } from "./assistant-mark";
import { allowedDestination, visibleCards, rolePages } from "@/lib/assistant-navigation";
import { AiActionCards } from "./ai-action-cards";
import { AssistantVoice, ReadAnswer } from "./assistant-action-form";
import { EditorialDialog } from "./editorial-dialog";
import { createClient } from "@/lib/supabase/client";
import { careAnswer } from "@/lib/ai-answer";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { ROLE_HOMES } from "@/lib/auth-navigation";
import { validateReport } from "@/lib/upload-policy";
import { ReportPicker } from "./report-picker";
type Message = {
  id: string;
  role: string;
  content: string;
  cards?: any[];
  activity?: any[];
};
type Props = {
  actor: any;
  initialSession?: string;
  caseId?: string;
  initialPrompt?: string;
  compact?: boolean;
  onSessionChange?: (id: string) => void;
};
const starters = [
  "Find accredited cardiac hospitals",
  "Upload a report and request hospital quotes",
  "Compare CABG costs in India, US and UAE",
  "Connect me with a human coordinator",
];
async function json(response: Response) {
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401) window.location.assign("/login?next=/ai");
    throw Error(data.error || "Your request could not be completed.");
  }
  return data;
}
export function AiWorkspace({
  actor,
  initialSession,
  caseId,
  initialPrompt,
  compact = false,
  onSessionChange,
}: Props) {
  const {t:uiLabel}=useInterfaceLanguage();
  const internal = (href: unknown) => allowedDestination(actor.role, href);
  const router = useRouter(),
    { t, language } = useLanguage(),
    { selectedCurrency } = useCurrency();
  const [sessions, setSessions] = useState<any[]>([]),
    [context, setContext] = useState<any>({
      cases: [],
      escalations: [],
      checkins: [],
    }),
    [messages, setMessages] = useState<Message[]>([]),
    [sessionId, setSessionId] = useState(initialSession || ""),
    [selectedCase, setSelectedCase] = useState(caseId || ""),
    [prompt, setPrompt] = useState(""),
    [plan,setPlan]=useState<Step[]>([]),[revision,setRevision]=useState<string|null>(null),[saving,setSaving]=useState(false),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [activity, setActivity] = useState<any[]>([]),
    [collapsed, setCollapsed] = useState(false),
    [historyOpen, setHistoryOpen] = useState(false),
    [deleting, setDeleting] = useState<any>(null),
    [renaming, setRenaming] = useState(""),
    [title, setTitle] = useState("");
  const [ready, setReady] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false),
    [vaultIds, setVaultIds] = useState<string[]>([]);
  const [isImported, setIsImported] = useState(false);
  const loadVersion = useRef(0);
  const sid = useRef(initialSession || ""),
    locked = useRef(false),
    abort = useRef<AbortController | null>(null),
    input = useRef<HTMLTextAreaElement>(null),
    bottom = useRef<HTMLDivElement>(null),
    lastAuto = useRef(""),
    initialSent = useRef(false),
    scrollPane = useRef<HTMLDivElement>(null),
    nearBottom = useRef(true);
  const savedKey = `medbridge_ai_session:${actor.id}`;
  useEffect(() => {
    if (window.matchMedia("(max-width:767px)").matches) setCollapsed(true);
  }, []);
  const refresh = useCallback(async () => {
    const data = await json(
      await fetch("/api/ai/sessions", { cache: "no-store" }),
    );
    if (data.actor.id !== actor.id || data.actor.role !== actor.role) {
      setPlan([]);setRevision(null);setMessages([]);
      setSessions([]);
      window.location.replace("/ai");
      throw new Error("Your account changed. Reopening the assistant.");
    }
    setSessions(data.sessions || []);
    setContext(data.context);
    return data;
  }, [actor.id, actor.role]);
  const choose = useCallback(
    async (id: string) => {
      if (locked.current) return;
      const version = ++loadVersion.current;
      setLoading(true);
      setError("");
      try {
        const data = await json(
          await fetch("/api/ai/sessions?id=" + encodeURIComponent(id), {
            cache: "no-store",
          }),
        );
        if (version !== loadVersion.current) return;
        sid.current = id;
        setPlan([]);setRevision(null);setSessionId(id);
        void coordinate("plan",{id,action:"read"}).then(d=>{if(version===loadVersion.current&&sid.current===id){setPlan(d.steps);setRevision(d.revision)}}).catch(()=>{if(sid.current===id)setError("Saved plan unavailable.")});
        setSelectedCase(data.session.case_id || "");
        setMessages(data.messages);
        setIsImported(!!data.session.import_key);
        sessionStorage.setItem(savedKey, id);
        onSessionChange?.(id);
        if (!compact)
          window.history.replaceState(null, "", "/ai?session=" + id);
        nearBottom.current = true;
      } catch (e) {
        setError(
          e instanceof Error ? e.message : t("Conversation unavailable."),
        );
      } finally {
        if (version === loadVersion.current) setLoading(false);
      }
    },
    [compact, onSessionChange, savedKey, t],
  );
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  useEffect(() => {
    let active = true;
    void importBrowserChats(actor.id)
      .then(() => active && refresh())
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [actor.id, refresh]);
  useEffect(() => {
    let active = true;
    void refresh()
      .then(async (data) => {
        if (active) {
          const id =
            initialSession ||
            (compact
              ? caseId
                ? data.sessions.find((s: any) => s.case_id === caseId)?.id
                : sessionStorage.getItem(savedKey)
              : null);
          if (id) await chooseRef.current(id);
          if (active) setReady(true);
        }
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
      abort.current?.abort();
    };
  }, [initialSession, compact, savedKey, refresh, caseId]);
  useRealtimeSync(
    [
      "ai_sessions",
      "ai_messages",
      "escalations",
      "recovery_checkins",
      "cases",
      "quotes",
    ],
    () => {
      void refresh().catch(() => {});
      if (sid.current && !locked.current) {
        const id = sid.current;
        void fetch("/api/ai/sessions?id=" + id)
          .then(json)
          .then((d) => {
            if (sid.current === id && !locked.current) setMessages(d.messages);
          })
          .catch(() => {});
      }
    },
  );
  useEffect(() => {
    if (nearBottom.current)
      bottom.current?.scrollIntoView({ block: "end", behavior: "instant" });
  }, [messages, activity]);
  const ensure = async () => {
    if (sid.current) return sid.current;
    const data = await json(
      await fetch("/api/ai/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: selectedCase || undefined }),
      }),
    );
    sid.current = data.session.id;
    setSessionId(data.session.id);
    sessionStorage.setItem(savedKey, data.session.id);
    onSessionChange?.(data.session.id);
    if (!compact)
      window.history.replaceState(null, "", "/ai?session=" + data.session.id);
    return data.session.id;
  };
  const navigate = (href: string) => {
    if (!internal(href)) {
      setError(t("This destination is unavailable."));
      return;
    }
    sessionStorage.setItem(
      "medbridge_ai_return_chat",
      `/ai?session=${sid.current}`,
    );
    router.push(href);
  };
  const send = async (value: string,planned=false) => {
    const text = value.trim();
    if (!text || locked.current || loading || !ready) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setActivity([]);
    setPrompt("");
    nearBottom.current = true;
    const requestId = crypto.randomUUID();
    const controller = new AbortController();
    abort.current = controller;
    try {
      const id = await ensure();
      setMessages((m) => [
        ...m,
        { id: requestId, role: "user", content: text },
      ]);
      const response = await fetch("/api/ai/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: id,
          message: text,
          requestId,
          currency: selectedCurrency,
          language,
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        await json(response);
        return;
      }
      const reader = response.body?.getReader();
      if (!reader) throw Error(t("The reply could not be loaded."));
      let buffer = "";
      const decoder = new TextDecoder();
      let destination = "",answered=false;
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const event of events) {
          if (!event.startsWith("data: ")) continue;
          const data = JSON.parse(event.slice(6));
          if (data.type === "activity")
            setActivity((a) => [
              ...a.filter((s) => s.id !== data.step.id),
              data.step,
            ]);
          if (data.type === "error") setError(data.error);
          if (data.type === "answer") {
            answered=true;
            setMessages((m) => [...m, data.message]);
            setActivity([]);
            const card = data.message.cards?.find(
              (c: any) => c.type === "navigation" && c.auto,
            );
            if (card&&!planned) destination = card.href;
          }
        }
      }
      await refresh();
      if (
        destination &&
        internal(destination) &&
        lastAuto.current !== requestId
      ) {
        lastAuto.current = requestId;
        navigate(destination);
      }
      return answered;
    } catch (e) {
      setError(
        controller.signal.aborted
          ? t("Reply stopped. Your saved conversation is available in history.")
          : e instanceof Error
            ? e.message
            : t("Please try again."),
      );
    } finally {
      locked.current = false;
      setBusy(false);
      abort.current = null;
      input.current?.focus();
    }
  };
  async function planAction(action:string,index?:number){
    if(saving||busy)return;
    setSaving(true);
    try{
      const id=await ensure();
      const data=await coordinate("plan",{id,revision,action,index,lines:action==="create"?prompt.trim().split(/\r?\n/).map(v=>v.trim()).filter(Boolean):undefined});
      if(id!==sid.current)return;
      setPlan(data.steps);setRevision(data.revision);
      if(action==="create")setPrompt("");
      return data;
    }catch{setError("Check dependencies and refresh the plan. A running step can be retried after three minutes.")}finally{setSaving(false)}
  }
  async function runStep(index:number){
    const id=sid.current;
    const started=await planAction("start",index);
    if(!started||!id||sid.current!==id)return;
    const ok=await send(plan[index].text,true);
    try{
      const next=await coordinate("plan",{id,revision:started.revision,index,action:ok?"answered":"failed"});
      if(sid.current===id){setRevision(next.revision);setPlan(next.steps)}
    }catch{setError("Refresh to check saved progress.")}
  }
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    if (initialPrompt && !initialSent.current && !loading && ready) {
      initialSent.current = true;
      void sendRef.current(initialPrompt);
    }
  }, [initialPrompt, loading, ready]);
  async function upload(file: File) {
    if (locked.current || loading || !ready) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      validateReport(file);
      const id = await ensure();
      const ticket = await json(
        await fetch("/api/ai/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "prepare",
            sessionId: id,
            name: file.name,
            size: file.size,
          }),
        }),
      );
      const result = await createClient()
        .storage.from("case-documents")
        .uploadToSignedUrl(ticket.path, ticket.token, file, {
          contentType:
            file.type ||
            (/\.pdf$/i.test(file.name)
              ? "application/pdf"
              : /\.txt$/i.test(file.name)
                ? "text/plain"
                : "image/jpeg"),
        });
      if (result.error)
        throw Error(t("Report upload failed. Please try again."));
      let extractedText = "";
      if (/\.(png|jpe?g)$/i.test(file.name))
        try {
          extractedText = await (
            await import("@/lib/report-ocr")
          ).readReportImage(file);
        } catch {}
      const saved = await json(
        await fetch("/api/ai/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "finalize",
            sessionId: id,
            receipt: ticket.receipt,
            extractedText,
          }),
        }),
      );
      if (saved.message) setMessages((m) => [...m, saved.message]);
      if (ticket.caseId) setSelectedCase(ticket.caseId);
      await refresh();
      setPrompt(
        t(
          actor.role === "patient"
            ? "Summarise my uploaded report for hospital review and help me request quotes."
            : "Summarise this report and help me organise the follow-up questions for my workspace.",
        ),
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : t("The report could not be attached."),
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function fresh(caseId = "") {
    if (locked.current) return;
    loadVersion.current++;
    setLoading(false);
    sid.current = "";
    setPlan([]);setRevision(null);setSessionId("");
    setIsImported(false);
    setMessages([]);
    setSelectedCase(caseId);
    setActivity([]);
    setError("");
    sessionStorage.removeItem(savedKey);
    if (!compact) window.history.replaceState(null, "", "/ai");
    setHistoryOpen(false);
    input.current?.focus();
  }
  function back() {
    const stored = sessionStorage.getItem("medbridge_ai_return_path");
    router.push(
      stored &&
        stored.startsWith("/") &&
        !stored.startsWith("//") &&
        !/[\\\u0000-\u0020]/.test(stored) &&
        !/^\/(ai|api|auth|login|signup)(?:\/|\?|$)/.test(stored)
        ? stored
        : ROLE_HOMES[actor.role] || "/profile",
    );
  }
  const recent = (
    <div className="ai-history-list">
      {sessions.some(s=>s.id===sessionId?plan.length:s.progress?.length)&&<details className="mb-3 rounded-xl border p-3 text-sm">
       <summary>{t(String("Action centre"))}</summary>
       {sessions.map(s=>{
        const states:string[]=s.id===sessionId?plan.map(v=>v.state):s.progress||[];
        if(!states.length)return null;
        return <button key={s.id} type="button" disabled={busy||saving} className="block w-full border-t py-3 text-start" onClick={()=>{if(s.id!==sessionId)void choose(s.id);setHistoryOpen(false)}}>
         <strong>{s.title}</strong><span className="block">{Array.from(new Set(states)).map(k=>t(k)+" · "+states.filter(v=>v===k).length).join(" / ")}</span>
        </button>
       })}
      </details>}
      {sessions.map((s) => (
        <div
          className={
            "ai-history-row " + (s.id === sessionId ? "is-current" : "")
          }
          key={s.id}
        >
          {renaming === s.id ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await json(
                    await fetch("/api/ai/sessions", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: s.id, title }),
                    }),
                  );
                  setRenaming("");
                  await refresh();
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              <input
                aria-label={t("Conversation name")}
                value={title}
                maxLength={100}
                autoFocus
                onChange={(e) => setTitle(e.target.value)}
              />
              <button aria-label={t("Save")}>
                <Check size={16} />
              </button>
            </form>
          ) : (
            <>
              <button
                className="ai-history-title"
                disabled={busy}
                onClick={() => {
                  void choose(s.id);
                  setHistoryOpen(false);
                }}
                title={s.title}
              >
                {s.title}
              </button>
              <button
                disabled={busy}
                aria-label={t("Rename conversation")}
                onClick={() => {
                  setRenaming(s.id);
                  setTitle(s.title);
                }}
              >
                <Pencil size={14} />
              </button>
              <button
                disabled={busy}
                aria-label={t("Delete conversation")}
                onClick={() => setDeleting(s)}
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  );
  return (
    <div
      className={`ai-workspace ${compact ? "is-compact" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}
    >
      {!compact && (
        <aside className="ai-sidebar">
          <div className="ai-sidebar-top">
            <button className="ai-back" onClick={back}>
              <ArrowLeft size={16} />
              {t("Back to portal")}
            </button>
            <button
              aria-label={t(collapsed ? "Expand sidebar" : "Collapse sidebar")}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>
          </div>
          <div className="ai-sidebar-content">
            <button
              className="ai-new-chat"
              disabled={busy}
              onClick={() => fresh()}
            >
              <Plus size={18} />
              {t("New chat")}
            </button>
            <p className="ai-section-label">{t("Recent conversations")}</p>
            {recent}
            <p className="ai-section-label">{t("Your care")}</p>
            {actor.role==="patient"&&<SavedFields apply={v=>setPrompt(old=>(old+" "+Object.entries(v).filter(([,x])=>x).map(([k,x])=>k+" = "+x).join(", ")).trim().slice(0,8000))}/>}
            {actor.role==="patient"&&context.cases.length>0&&<button className="ai-task-item" onClick={()=>{
              const due=context.checkins.find((v:any)=>Date.parse(v.due_on)<=Date.now());
              const pending=context.escalations.find((v:any)=>v.status!=="resolved");
              fresh(due?.case_id||pending?.case_id||selectedCase||context.cases[0].id);
              setPrompt(t(due?"Help me complete my recovery check-in.":pending?"Help me prepare a follow-up on my pending coordinator request.":"Review the next steps for this case and identify what is still missing."));
            }}>{t(String("Prepare my next step"))} · {context.checkins.filter((v:any)=>Date.parse(v.due_on)<=Date.now()).length} {t(String("check-ins due"))}</button>}
            {context.cases.map((c: any) => (
              <button
                className="ai-case-item"
                key={c.id}
                disabled={busy}
                onClick={() => fresh(c.id)}
              >
                <span>{c.case_number}</span>
                <small>{c.target_specialty}</small>
              </button>
            ))}
            {context.escalations
              .filter((e: any) => e.status !== "resolved")
              .map((e: any) => (
                <button
                  className="ai-task-item"
                  key={e.id}
                  onClick={() =>
                    navigate(`/patient/cases/${e.case_id}?tab=messages`)
                  }
                >
                  {t(
                    e.status === "claimed"
                      ? "Coordinator assigned"
                      : "Coordinator request pending",
                  )}
                </button>
              ))}
            {context.checkins.map((c: any) => (
              <button
                className="ai-task-item"
                key={c.id}
                onClick={() => {
                  fresh(c.case_id);
                  setPrompt(t("Help me complete my recovery check-in."));
                }}
              >
                {t("Recovery check-in")} ·{" "}
                {new Date(c.due_on).toLocaleDateString()}
              </button>
            ))}
            {actor.role === "patient" && !context.cases.length && (
              <p className="ai-small">
                {t("Your cases and recovery check-ins will appear here.")}
              </p>
            )}
          </div>
          <div className="ai-sidebar-account">
            <UserRound size={18} />
            <span>{actor.full_name}</span>
          </div>
        </aside>
      )}
      <section className="ai-main">
        <EditorialDialog
          open={vaultOpen}
          onClose={() => !busy && setVaultOpen(false)}
          title="Choose saved reports"
          busy={busy}
          wide
        >
          <div className="space-y-4">
            <ReportPicker
              condition={prompt}
              selected={vaultIds}
              onSelect={setVaultIds}
            />
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700"
              >
                {error}
              </FeedbackMessage>
            )}
            <button
              type="button"
              className="editorial-button w-full"
              disabled={busy || !vaultIds.length}
              onClick={async () => {
                if (locked.current) return;
                locked.current = true;
                setBusy(true);
                setError("");
                try {
                  const id = await ensure();
                  for (const vaultId of vaultIds) {
                    const d = await json(
                      await fetch("/api/ai/documents", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "from-vault",
                          sessionId: id,
                          vaultId,
                        }),
                      }),
                    );
                    if (d.message) setMessages((m) => [...m, d.message]);
                    if (d.caseId) setSelectedCase(d.caseId);
                  }
                  await refresh();
                  setVaultOpen(false);
                  setPrompt(
                    "Help me organise the selected reports and prepare my care questions.",
                  );
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  locked.current = false;
                  setBusy(false);
                }
              }}
            >
              {busy
                ? uiLabel("Attaching selected reports…")
                : uiLabel("Attach selected reports to this care conversation")}
            </button>
          </div>
        </EditorialDialog>
        <header
          className="ai-chat-header"
          aria-label={t("Your care assistant")}
        >
          <div>
            <span className="ai-header-mark">
              <AssistantMark size={24} />
            </span>
            <strong>{t("Your care assistant")}</strong>
          </div>
          <div className="ai-header-actions">
            {compact ? (
              <>
                <button
                  disabled={busy}
                  aria-label={t("Recent conversations")}
                  onClick={() => setHistoryOpen(!historyOpen)}
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                <button
                  disabled={busy}
                  onClick={() => fresh()}
                  aria-label={t("New chat")}
                >
                  <Plus size={18} />
                </button>
                <button
                  disabled={busy}
                  className="ai-expand"
                  aria-label={t("Open full workspace")}
                  title={t("Open full workspace")}
                  onClick={() => {
                    sessionStorage.setItem(
                      "medbridge_ai_return_path",
                      window.location.pathname + window.location.search,
                    );
                    router.push(sessionId ? `/ai?session=${sessionId}` : "/ai");
                  }}
                >
                  {t("Open full workspace")} <ExternalLink size={14} />
                </button>
              </>
            ) : (
              <>
                <LanguageSelector />
                <CurrencySelector />
              </>
            )}
          </div>
        </header>
        {compact && historyOpen && (
          <div className="ai-compact-history">{recent}</div>
        )}
        <div
          className="ai-conversation"
          ref={scrollPane}
          onScroll={() => {
            const el = scrollPane.current;
            if (el)
              nearBottom.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 120;
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0]) void upload(e.dataTransfer.files[0]);
          }}
        >
          {loading ? (
            <div
              className="ai-message-skeleton"
              aria-label={t("Loading conversation")}
            >
              <i />
              <i />
              <i />
            </div>
          ) : !messages.length ? (
            <div className="ai-empty">
              <h1>{t("How can MedBridge help with your care today?")}</h1>
              <p>
                {t(
                  "Explore your options, keep your reports together, or speak with your care team.",
                )}
              </p>
              <div className="ai-starters">
                {(actor.role === "patient"
                  ? [...starters, "What needs my attention today?", "Plan my medical trip", "My preferences", "Set a reminder", "My action history", "Show my tools"]
                  : [...rolePages(actor.role).slice(1, 4).map(p => "Open " + p.label), "My workspace summary", "Show my tools"]
                ).map((s, i) => (
                  <button
                    key={s}
                    disabled={busy}
                    onClick={() =>
                      i === 1 && actor.role === "patient"
                        ? document
                            .getElementById(
                              `ai-file-${compact ? "compact" : "full"}`,
                            )
                            ?.click()
                        : void send(s)
                    }
                  >
                    {t(s)} <span><ActionArrow external /></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="ai-messages">
              {isImported && (
                <p className="ai-small">
                  {t(
                    "Earlier messages were imported from this account’s browser history. Their original dates are not known.",
                  )}
                </p>
              )}
              {selectedCase && (
                <p className="ai-case-context">
                  {t("Case context")}:{" "}
                  {context.cases.find((c: any) => c.id === selectedCase)
                    ?.case_number || t("Your linked case")}
                </p>
              )}
              {messages.map((m) => (
                <article key={m.id} className={`ai-message is-${m.role}`}>
                  <div className="ai-message-label">
                    {m.role === "user" ? t("You") : t("Care assistant")}
                  </div>
                  <AssistantMessage
                    content={
                      m.role === "assistant"
                        ? t(careAnswer(m.content, m.cards))
                        : m.content
                    }
                  />
                  <AiActionCards
                    messageId={m.id}
                    cards={visibleCards(actor.role, m.cards || [])}
                    onAsk={(s) => void send(s)}
                    onNavigate={navigate}
                  />
                  {m.role === "assistant" && (
                    <><ReadAnswer text={t(careAnswer(m.content,m.cards))} language={language}/><AssistantFeedback messageId={m.id} /></>
                  )}
                </article>
              ))}
            </div>
          )}
          {busy && (
            <div className="ai-live-activity" role="status">
              <p>{t("Care assistant")}</p>
              {activity.map((a) => (
                <p key={a.id} className={`is-${a.status}`}>
                  {a.status === "done" ? (
                    <Check size={14} />
                  ) : (
                    <span className="ai-activity-dot" />
                  )}
                  {t(a.label)}
                </p>
              ))}
            </div>
          )}
          <div ref={bottom} />
        </div>
        <div className="ai-composer-wrap">
          {error && (
            <FeedbackMessage role="alert">{error}</FeedbackMessage>
          )}
          {plan.length>0?<details open className="max-h-48 overflow-auto rounded-2xl border bg-white p-3 text-sm">
           <summary>{t("Review requests")} · {plan.filter(s=>s.state==="done").length}/{plan.length}</summary>
           <p>Check the result and any action confirmations before marking a step complete.</p>
           <ol>{plan.map((step,index)=><li key={index} className="break-words border-b py-2">{index+1}. {step.text} · {step.state} ({step.attempts}/4)
            {step.after.length>0&&<small> · After {step.after.map(n=>n+1).join(", ")}</small>}
            {step.state==="answered"?<div><button disabled={busy||saving} type="button" className="partner-text-link" onClick={()=>void planAction("confirm",index)}>Mark complete</button>
             <button className="ms-4" type="button" disabled={busy||saving||step.attempts>=4} onClick={()=>void planAction("retry",index)}>Prepare retry</button></div>:
             step.state!=="done"&&<button type="button" className="partner-text-link block" disabled={!!prompt||busy||loading||saving||!ready||step.attempts>=4||step.after.some(i=>plan[i].state!=="done")} onClick={()=>void runStep(index)}>{step.attempts?"Retry request":t("Ask about next step")}</button>}
           </li>)}</ol>
           <button type="button" disabled={busy||saving} onClick={()=>{if(window.confirm("Remove saved plan?"))void planAction("clear")}}>{t("Clear")}</button>
          </details>:prompt.includes("\n")&&<div className="text-sm">Steps run in order. Prefix a step with [1,2] to require steps 1 and 2.
          <button disabled={busy||saving||loading||!ready} className="partner-text-link ms-2" type="button" onClick={()=>void planAction("create")}>{t("Plan one request per line")}</button></div>}
          <form
            className="ai-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void send(prompt);
            }}
          >
            <textarea
              ref={input}
              value={prompt}
              maxLength={8000}
              rows={1}
              aria-label={t("Message your care assistant")}
              placeholder={t("Ask a question or share a report…")}
              onChange={(e) => {
                setPrompt(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height =
                  Math.min(e.target.scrollHeight, 160) + "px";
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send(prompt);
                }
              }}
            />
            <div className="ai-composer-actions">
              <AssistantVoice language={language} onText={value=>setPrompt(p=>(p+" "+value).trim().slice(0,8000))}/>
              {actor.role === "patient" && (
                <button
                  type="button"
                  className="ai-upload-button"
                  disabled={busy || loading || !ready}
                  onClick={() => {
                    setVaultIds([]);
                    setVaultOpen(true);
                  }}
                >
                  <Paperclip size={18} />
                  <UiCopy value="Use my vault"/>
                </button>
              )}
              <label
                className="ai-upload-button"
                title={t("Attach a medical report")}
              >
                <Paperclip size={18} />
                <span>{t("Attach report")}</span>
                <input
                  id={`ai-file-${compact ? "compact" : "full"}`}
                  className="sr-only"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  disabled={busy || loading || !ready}
                  onChange={(e) => {
                    if (e.target.files?.[0]) void upload(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {compact ? (
                <CurrencySelector placement="up" />
              ) : (
                <span className="ai-small">
                  {t("PDF, JPG, PNG or TXT · up to 20 MB")}
                </span>
              )}
              {busy ? (
                <button
                  type="button"
                  className="ai-send"
                  disabled={!abort.current}
                  aria-label={t(abort.current ? "Stop reply" : "Saving…")}
                  onClick={() => abort.current?.abort()}
                >
                  {abort.current ? (
                    <Square size={14} />
                  ) : (
                    <span className="h-4 w-4 animate-spin rounded-full border border-white/40 border-t-white" />
                  )}
                </button>
              ) : (
                <button
                  className="ai-send"
                  disabled={!prompt.trim() || loading || !ready}
                  aria-label={t("Send message")}
                >
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
          </form>
          <div className="ai-composer-note">
            <span>
              {t("Care coordination, not diagnosis or emergency care.")}
            </span>
            <button
              disabled={busy}
              onClick={() => void send("Connect me with a human coordinator")}
            >
              {t("Talk to a person")}
            </button>
          </div>
        </div>
      </section>
      <EditorialDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={t("Delete this conversation?")}
      >
        {error && (
          <FeedbackMessage role="alert" className="ai-inline-error">
            {error}
          </FeedbackMessage>
        )}
        <p className="text-sm text-slate-600">
          {t(
            "This deletes the chat. Case records and coordinator handoffs are retained in your care record.",
          )}
        </p>
        <div className="mt-5 flex gap-4">
          <button
            className="editorial-button"
            onClick={async () => {
              try {
                await json(
                  await fetch("/api/ai/sessions", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: deleting.id }),
                  }),
                );
                if (deleting.id === sessionId) fresh();
                setDeleting(null);
                await refresh();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            {t("Delete conversation")}
          </button>
          <button onClick={() => setDeleting(null)}>{t("Cancel")}</button>
        </div>
      </EditorialDialog>
    </div>
  );
}
