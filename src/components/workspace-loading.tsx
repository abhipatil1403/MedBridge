import { LoaderCircle } from "lucide-react";

export function WorkspaceLoading({
  title = "Opening your workspace",
}: {
  title?: string;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto min-h-[70vh] max-w-5xl px-6 py-16"
    >
      <div className="mb-12 flex items-center gap-4">
        <LoaderCircle
          aria-hidden="true"
          strokeWidth={1.35}
          className="h-6 w-6 animate-spin text-[#0B5C4C]"
        />
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-[#0B1F3A]">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            This will only take a moment.
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-slate-200/80 bg-white p-6"
          >
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="mt-5 h-2 w-2/3 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </section>
  );
}
