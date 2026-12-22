"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AiWorkspace } from "./ai-workspace";
export function PatientAIChat({
  caseId,
  isFloating,
  initialPrompt,
}: {
  caseId?: string;
  isFloating?: boolean;
  initialPrompt?: string;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [actor, setActor] = useState<any>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/ai/sessions", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        if (active) setActor(d.actor);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, []);
  if (!actor)
    return (
      <div className="p-6 text-sm text-slate-600">
        {error || ""}
        <Link className="ml-2 text-[#0B5C4C]" href="/login?next=/ai">
          {error ? uiLabel("Sign in to use your care assistant") : ""}
        </Link>
        {!error && (
          <div
            className="ai-message-skeleton"
            aria-label={uiLabel("Loading conversation")}
          >
            <i />
            <i />
          </div>
        )}
      </div>
    );
  return (
    <div
      className={
        isFloating
          ? "h-full"
          : "h-[680px] overflow-hidden rounded-2xl border border-slate-200/80"
      }
    >
      <AiWorkspace
        actor={actor}
        compact
        caseId={caseId}
        initialPrompt={initialPrompt}
      />
    </div>
  );
}
