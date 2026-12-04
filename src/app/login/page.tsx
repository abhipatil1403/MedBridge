"use client";
import { useEffect, useRef, useState, Suspense } from "react";
import Link from "@/components/workspace-link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, LoaderCircle } from "lucide-react";
const roles = [
  { role: "patient", label: "Patient" },
  { role: "coordinator", label: "Operations" },
  { role: "provider_owner", label: "Provider" },
  { role: "compliance_reviewer", label: "Compliance" },
  { role: "local_partner", label: "Ground partner" },
  { role: "admin", label: "Admin" },
];
const ERRORS: Record<string, string> = {
  confirmation:
    "Email confirmation could not be completed. Try signing in or reopen your confirmation link.",
  session: "Your session expired. Please sign in again.",
  connection: "Your workspace could not connect. Please try again.",
  profile: "Your care profile is unavailable. Contact your care team.",
};
function Login() {
  const params = useSearchParams();
  const [phase, setPhase] = useState<"idle" | "authenticating" | "opening">(
    "idle",
  );
  const [error, setError] = useState(ERRORS[params.get("error") || ""] || "");
  const [demo, setDemo] = useState(false);
  const [destination, setDestination] = useState("");
  const [slow, setSlow] = useState(false);
  const locked = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const busy = phase !== "idle";
  useEffect(() => {
    setSlow(false);
    if (phase === "idle") return;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => () => pending.current?.abort(), []);
  const signIn = async (endpoint: string, payload: Record<string, unknown>) => {
    if (locked.current) return;
    locked.current = true;
    setPhase("authenticating");
    setError("");
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Sign in failed. Please try again.");
      if (
        typeof data.redirectUrl !== "string" ||
        !data.redirectUrl.startsWith("/")
      )
        throw new Error(
          "Your workspace could not be opened. Please try again.",
        );
      const target = new URL(data.redirectUrl, window.location.origin);
      if (target.origin !== window.location.origin)
        throw new Error("Invalid workspace destination.");
      setDestination(target.pathname + target.search + target.hash);
      setPhase("opening");
      // A fresh document request uses the committed session cookies and cannot reuse
      // an unauthenticated App Router response or race router.push with refresh.
      window.location.replace(target.href);
    } catch (e) {
      setError(
        controller.signal.aborted
          ? "Sign in is taking too long. Check your connection and try again."
          : e instanceof Error
            ? e.message
            : "Unable to sign in. Please try again.",
      );
      setPhase("idle");
      locked.current = false;
    } finally {
      clearTimeout(timeout);
      pending.current = null;
    }
  };
  if (phase === "opening")
    return (
      <section
        className="editorial-page max-w-lg"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <CheckCircle2
          strokeWidth={1.35}
          className="mb-6 h-10 w-10 text-[#0B5C4C]"
        />
        <p className="editorial-eyebrow">Welcome back</p>
        <h1 className="editorial-title">You’re signed in.</h1>
        <p className="mt-5 flex items-center gap-3 text-slate-500">
          <LoaderCircle
            strokeWidth={1.35}
            className="h-4 w-4 animate-spin"
            aria-hidden="true"
          />
          Opening your workspace…
        </p>
        {slow && (
          <p className="mt-4 text-sm text-slate-500">
            Your care updates are taking a moment to load.
          </p>
        )}
        <a
          href={destination}
          className="mt-8 inline-flex text-sm text-[#0B5C4C] underline"
        >
          Continue to your workspace →
        </a>
      </section>
    );
  return (
    <div className="editorial-page max-w-lg">
      <header className="mb-10">
        <p className="editorial-eyebrow">Welcome back</p>
        <h1 className="editorial-title">Continue your care journey.</h1>
      </header>
      <form
        className="space-y-5"
        aria-busy={busy}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void signIn("/api/auth/login", {
            email: String(form.get("email") || "").trim(),
            password: String(form.get("password") || ""),
            next: params.get("next") || params.get("redirect"),
          });
        }}
      >
        <label className="block text-sm">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            readOnly={busy}
            className="editorial-field mt-2"
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            readOnly={busy}
            className="editorial-field mt-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button disabled={busy} className="editorial-button w-full">
          {busy ? (
            <>
              <LoaderCircle
                strokeWidth={1.35}
                aria-hidden="true"
                className="h-4 w-4 animate-spin"
              />
              Signing in…
            </>
          ) : (
            "Sign in →"
          )}
        </button>
        {busy && (
          <p
            role="status"
            aria-live="polite"
            className="text-center text-sm text-slate-500"
          >
            {slow
              ? "Still connecting. Your details are being checked…"
              : "Checking your details…"}
          </p>
        )}
      </form>
      <p className="mt-6 text-sm text-slate-500">
        New to MedBridge?{" "}
        <Link href="/signup" className="text-[#0B5C4C]">
          Create an account
        </Link>
      </p>
      <div className="mt-10 border-t border-slate-200/80 pt-5">
        <button
          disabled={busy}
          aria-expanded={demo}
          onClick={() => setDemo(!demo)}
          className="text-sm text-slate-500"
        >
          Explore demo workspaces {demo ? "−" : "+"}
        </button>
        {demo && (
          <div className="mt-4 divide-y divide-slate-200/70">
            {roles.map((r) => (
              <button
                key={r.role}
                disabled={busy}
                className="flex w-full justify-between py-4 text-sm disabled:opacity-50"
                onClick={() =>
                  void signIn("/api/auth/demo-login", { role: r.role })
                }
              >
                {r.label}
                <span className="text-[#0B5C4C]">Open →</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="editorial-page max-w-lg" role="status">
          Preparing sign in…
        </div>
      }
    >
      <Login />
    </Suspense>
  );
}
