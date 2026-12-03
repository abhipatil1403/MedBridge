"use client";
import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
const roles = [
  { role: "patient", label: "Patient", href: "/patient/cases" },
  { role: "coordinator", label: "Operations", href: "/ops/cases" },
  { role: "provider_owner", label: "Provider", href: "/provider" },
  { role: "compliance_reviewer", label: "Compliance", href: "/compliance" },
  { role: "local_partner", label: "Ground partner", href: "/partner" },
  { role: "admin", label: "Admin", href: "/admin" },
];
function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    params.get("error")
      ? "Email confirmation could not be completed. Try signing in or reopen your confirmation link."
      : "",
  );
  const [demo, setDemo] = useState(false);
  return (
    <div className="editorial-page max-w-lg">
      <header className="mb-10">
        <p className="editorial-eyebrow">Welcome back</p>
        <h1 className="editorial-title">Continue your care journey.</h1>
      </header>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const form = new FormData(e.currentTarget);
          setBusy(true);
          setError("");
          try {
            const { error } = await createClient().auth.signInWithPassword({
              email: String(form.get("email")),
              password: String(form.get("password")),
            });
            if (error) throw error;
            window.dispatchEvent(new Event("medbridge_auth_changed"));
            const response = await fetch("/api/auth/current-user");
            const data = await response.json();
            if (!data.profile)
              throw new Error(
                "Your account has no care profile. Contact the care team.",
              );
            const next = params.get("next");
            router.push(
              next?.startsWith("/") && !next.startsWith("//")
                ? next
                : roles.find((r) => r.role === data.profile.role)?.href ||
                    "/profile",
            );
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Sign in failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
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
            className="editorial-field mt-2"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button disabled={busy} className="editorial-button w-full">
          {busy ? "Signing in…" : "Sign in →"}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-500">
        New to MedBridge?{" "}
        <Link href="/signup" className="text-[#0B5C4C]">
          Create an account
        </Link>
      </p>
      <div className="mt-10 border-t border-slate-200/80 pt-5">
        <button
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
                className="flex w-full justify-between py-4 text-sm"
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    const response = await fetch("/api/auth/demo-login", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ role: r.role }),
                    });
                    const data = await response.json();
                    if (!response.ok)
                      throw new Error(data.error || "Demo unavailable");
                    window.dispatchEvent(new Event("medbridge_auth_changed"));
                    router.push(data.redirectUrl);
                    router.refresh();
                  } catch (e) {
                    setError(
                      e instanceof Error ? e.message : "Demo unavailable",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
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
    <Suspense fallback={<p className="editorial-page">Loading sign in…</p>}>
      <Login />
    </Suspense>
  );
}
