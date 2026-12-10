"use client";
import { FeedbackMessage } from "@/components/feedback";
import { PageHeading } from "@/components/page-heading";

import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/workspace-link";
import { LoaderCircle } from "@/components/ui-icons";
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
export default function LoginForm({
  errorCode,
  next,
}: {
  errorCode?: string;
  next?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(ERRORS[errorCode || ""] || "");
  const [demo, setDemo] = useState(false);
  const locked = useRef(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const signIn = async (endpoint: string, payload: Record<string, unknown>) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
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
      setBusy(false);
      locked.current = false;
    } finally {
      clearTimeout(timeout);
      pending.current = null;
    }
  };
  return (
    <div className="auth-page">
      <header className="auth-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Welcome back"} />
        </p>
        <PageHeading>
          <TranslatedText text={"Sign in"} />
        </PageHeading>
      </header>
      <form
        className="auth-form"
        aria-busy={busy}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void signIn("/api/auth/login", {
            email: String(form.get("email") || "").trim(),
            password: String(form.get("password") || ""),
            next,
          });
        }}
      >
        <label className="block text-sm">
          <TranslatedText text={"Email"} />
          <LocalizedInput
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            readOnly={busy}
            className="editorial-field mt-2"
          />
        </label>
        <label className="block text-sm">
          <TranslatedText text={"Password"} />
          <LocalizedInput
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            readOnly={busy}
            className="editorial-field mt-2"
          />
        </label>
        {error && (
          <FeedbackMessage role="alert" className="text-sm text-red-700" inline>
            {error}
          </FeedbackMessage>
        )}
        <button disabled={busy} className="editorial-button w-full">
          {busy ? (
            <>
              <LoaderCircle
                strokeWidth={1.35}
                aria-hidden="true"
                className="h-4 w-4 animate-spin"
              />
              <TranslatedText text={"Signing in…"} />
            </>
          ) : (
            <TranslatedText text="Sign in →" />
          )}
        </button>
      </form>
      <p className="mt-4 text-sm">
        <Link href="/forgot-password" className="text-[#0b5c4c]">
          <TranslatedText text="Forgot password?" />
        </Link>
      </p>
      <p className="auth-links">
        <TranslatedText text={"New to MedBridge?"} />{" "}
        <Link
          href={"/signup" + (next ? "?next=" + encodeURIComponent(next) : "")}
          className="text-[#0B5C4C]"
        >
          <TranslatedText text={"Create an account"} />
        </Link>
      </p>
      <div className="auth-more">
        <button
          disabled={busy}
          aria-expanded={demo}
          onClick={() => setDemo(!demo)}
          className="text-sm text-slate-500"
        >
          <TranslatedText text={"Explore demo workspaces"} />
          {demo ? "−" : "+"}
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
                <span className="text-[#0B5C4C]">
                  <TranslatedText text={"Open →"} />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
