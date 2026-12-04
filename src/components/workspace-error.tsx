"use client";
export function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="editorial-page">
      <p className="editorial-eyebrow">Workspace connection</p>
      <h1 className="editorial-title">We couldn’t load this workspace.</h1>
      <p className="my-6 max-w-xl text-base text-slate-500">
        Your saved information is safe. There may be a temporary connection
        issue. Try loading the latest information again.
      </p>
      <button type="button" className="editorial-button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
