"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AssistantMark } from "./assistant-mark";
import { AiWorkspace } from "./ai-workspace";
import { useRouter } from "next/navigation";
import { EditorialDialog } from "./editorial-dialog";
import {
  caseIdFromPath,
  clearPortalActionHash,
  portalActionFromHash,
  type PortalActionDetails,
} from "@/lib/portal-actions";
export function FloatingAILauncher() {
  const [open, setOpen] = useState(false);
  const [actor, setActor] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [returnChat, setReturnChat] = useState("");
  const router = useRouter();
  const launching = useRef(false);
  const showAuthenticated = async (details: PortalActionDetails = {}) => {
    if (launching.current) return;
    launching.current = true;
    setChecking(true);
    try {
      const response = await fetch("/api/ai/sessions", { cache: "no-store" });
      if (response.status === 401) {
        router.push("/login?next=/ai");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setActor(data.actor);
      const nextCase =
        data.actor.role === "patient"
          ? details.caseId || caseIdFromPath(pathname)
          : undefined;
      setCaseId(nextCase);
      setPrompt(details.prompt);
      setSessionId(
        nextCase
          ? ""
          : sessionStorage.getItem(`medbridge_ai_session:${data.actor.id}`) ||
              "",
      );
      setKey((k) => k + 1);
      setOpen(true);
      sessionStorage.setItem(
        "medbridge_ai_return_path",
        window.location.pathname + window.location.search,
      );
    } catch {
      router.push("/ai");
    } finally {
      launching.current = false;
      setChecking(false);
    }
  };
  const showRef = useRef(showAuthenticated);
  showRef.current = showAuthenticated;
  const [prompt, setPrompt] = useState<string>();
  const [key, setKey] = useState(0);
  const [caseId, setCaseId] = useState<string>();
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current !== pathname) {
      setOpen(false);
      previousPath.current = pathname;
    }
    const show = (e?: Event) => {
      const details =
        (e as CustomEvent<PortalActionDetails> | undefined)?.detail || {};
      void showRef.current(details);
    };
    const stored = sessionStorage.getItem("medbridge_ai_return_chat") || "";
    setReturnChat(
      /^\/ai(?:\?session=[a-f0-9-]{36})?$/.test(stored) ? stored : "",
    );
    const fromHash = () => {
      if (portalActionFromHash(window.location.hash) === "assistant") {
        show();
        clearPortalActionHash();
      }
    };
    window.addEventListener("open_medbridge_ai", show);
    window.addEventListener("hashchange", fromHash);
    fromHash();
    return () => {
      window.removeEventListener("open_medbridge_ai", show);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [pathname]);
  if (/^\/(ai|login|signup)(\/|$)/.test(pathname)) return null;
  return (
    <>
      {returnChat && (
        <div className="ai-return-toast">
          <span>Opened with your care assistant</span>
          <button
            onClick={() => {
              sessionStorage.removeItem("medbridge_ai_return_chat");
              router.push(returnChat);
            }}
          >
            Return to AI chat →
          </button>
          <button
            aria-label="Dismiss"
            onClick={() => {
              setReturnChat("");
              sessionStorage.removeItem("medbridge_ai_return_chat");
            }}
          >
            ×
          </button>
        </div>
      )}
      <button
        id="ai-assistant"
        disabled={checking}
        aria-busy={checking}
        onClick={() => void showAuthenticated()}
        className="assistant-launcher fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#0B5C4C] p-1.5 text-white shadow-sm"
        aria-label="Open care assistant"
      >
        <AssistantMark size={44} />
      </button>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Your care companion"
        drawer
        widthClass="max-w-[540px]"
        hideHeader
      >
        <button
          className="ai-popup-close"
          aria-label="Close care assistant"
          onClick={() => setOpen(false)}
        >
          ×
        </button>
        <div className="flex h-[min(740px,calc(100dvh-64px))] min-h-0 flex-col">
          {actor && (
            <AiWorkspace
              key={key}
              actor={actor}
              compact
              initialPrompt={prompt}
              caseId={caseId}
              initialSession={sessionId || undefined}
            />
          )}
        </div>
      </EditorialDialog>
    </>
  );
}
