"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AssistantMark } from "./assistant-mark";
import { AiWorkspace } from "./ai-workspace";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/language-context";
import { X, ArrowUpRight } from "@/components/ui-icons";
import { EditorialDialog } from "./editorial-dialog";
import {
  caseIdFromPath,
  clearPortalActionHash,
  portalActionFromHash,
  type PortalActionDetails,
} from "@/lib/portal-actions";
export function FloatingAILauncher() {
  const {t:uiLabel}=useInterfaceLanguage();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [invitation, setInvitation] = useState(false);
  const dismissInvitation = () => {
    setInvitation(false);
    try {
      sessionStorage.setItem("medbridge_assistant_invitation_dismissed", "1");
    } catch {}
  };
  useEffect(() => {
    try {
      setInvitation(
        sessionStorage.getItem("medbridge_assistant_invitation_dismissed") !==
          "1",
      );
    } catch {
      setInvitation(true);
    }
  }, []);
  const [open, setOpen] = useState(false);
  const [actor, setActor] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [returnChat, setReturnChat] = useState("");
  const router = useRouter();
  const launching = useRef(false);
  useEffect(() => {
    if (!invitation || pathname !== "/") return;
    const onScroll = () => {
      if (window.scrollY > 160) setInvitation(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const timer = window.setTimeout(() => {
      if (!document.activeElement?.closest(".assistant-invitation"))
        setInvitation(false);
    }, 12000);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [invitation, pathname]);
  const showAuthenticated = async (details: PortalActionDetails = {}) => {
    if (launching.current) return;
    dismissInvitation();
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
  if (
    /^\/(ai|login|signup)(\/|$)/.test(pathname) ||
    /^\/consultations\/[^/]+\/room$/.test(pathname)
  )
    return null;
  return (
    <>
      {returnChat && (
        <div className="ai-return-toast">
          <span><UiCopy value="Opened with your care assistant"/></span>
          <button
            onClick={() => {
              sessionStorage.removeItem("medbridge_ai_return_chat");
              router.push(returnChat);
            }}
          >
            <UiCopy value="Return to AI chat"/> <ActionArrow />
          </button>
          <button
            aria-label={uiLabel("Dismiss")}
            onClick={() => {
              setReturnChat("");
              sessionStorage.removeItem("medbridge_ai_return_chat");
            }}
          >
            ×
          </button>
        </div>
      )}
      {pathname === "/" && invitation && !open && !returnChat && (
        <aside
          className="assistant-invitation"
          aria-label={t("Care assistant")}
        >
          <button
            className="assistant-invitation-close"
            aria-label={t("Dismiss")}
            onClick={dismissInvitation}
          >
            <X size={16} strokeWidth={1.35} />
          </button>
          <p>{t("Need a hand planning your care?")}</p>
          <button
            className="assistant-invitation-action"
            disabled={checking}
            onClick={() => void showAuthenticated()}
          >
            {checking ? t("Opening your workspace…") : t("Ask your care assistant")}{" "}
            <ArrowUpRight size={16} strokeWidth={1.35} />
          </button>
        </aside>
      )}
      <button
        id="ai-assistant"
        disabled={checking}
        aria-busy={checking}
        onClick={() => void showAuthenticated()}
        className="assistant-launcher fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#0B5C4C] p-1.5 text-white shadow-sm"
        aria-label={uiLabel("Open care assistant")}
      >
        <AssistantMark size={36} />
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
          aria-label={uiLabel("Close care assistant")}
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
