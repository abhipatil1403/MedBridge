"use client";
import {UiCopy} from "@/components/ui-copy";
export function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="editorial-page">
      <p className="editorial-eyebrow"><UiCopy value="Workspace connection"/></p>
      <h1 className="editorial-title"><UiCopy value="We couldn’t load this workspace."/></h1>
      <p className="my-6 max-w-xl text-base text-slate-500">
        <UiCopy value="Your saved information is safe. There may be a temporary connection issue. Try loading the latest information again."/>
      </p>
      <button type="button" className="editorial-button" onClick={reset}>
        <UiCopy value="Try again"/>
      </button>
    </main>
  );
}
