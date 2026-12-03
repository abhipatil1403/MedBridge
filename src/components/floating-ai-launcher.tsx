"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, RotateCcw } from "lucide-react";
import { PatientAIChat } from "./patient-ai-chat";
import { EditorialDialog } from "./editorial-dialog";
import {
  caseIdFromPath,
  clearPortalActionHash,
  portalActionFromHash,
  type PortalActionDetails,
} from "@/lib/portal-actions";
export function FloatingAILauncher() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState<string>();
  const [key, setKey] = useState(0);
  const [caseId, setCaseId] = useState<string>();
  const context = useRef<string | undefined>(undefined);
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
      const nextCase = details.caseId || caseIdFromPath(pathname);
      if (context.current !== nextCase || details.prompt) setKey((k) => k + 1);
      context.current = nextCase;
      setCaseId(nextCase);
      setPrompt(details.prompt);
      setOpen(true);
    };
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
    /^\/(ops|provider|compliance|partner|admin|login|signup)(\/|$)/.test(
      pathname,
    )
  )
    return null;
  return (
    <>
      <button
        id="ai-assistant"
        onClick={() => {
          const nextCase = caseIdFromPath(pathname);
          if (context.current !== nextCase) setKey((k) => k + 1);
          context.current = nextCase;
          setCaseId(nextCase);
          setPrompt(undefined);
          setOpen(true);
        }}
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B5C4C] text-white shadow-sm"
        aria-label="Ask MedBridge AI"
      >
        <Bot size={21} strokeWidth={1.35} />
      </button>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ask MedBridge"
        drawer
      >
        <button
          className="mb-4 flex items-center gap-2 text-sm text-slate-500"
          onClick={() => {
            setPrompt(undefined);
            setKey((k) => k + 1);
          }}
        >
          <RotateCcw size={15} strokeWidth={1.35} />
          Start a new conversation
        </button>
        <div className="flex h-[min(600px,65vh)] min-h-0 flex-col">
          <PatientAIChat
            key={key}
            isFloating
            initialPrompt={prompt}
            caseId={caseId}
          />
        </div>
      </EditorialDialog>
    </>
  );
}
