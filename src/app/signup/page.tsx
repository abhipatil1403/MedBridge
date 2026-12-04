"use client";
import { useState } from "react";
import Link from "@/components/workspace-link";
export default function Page() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  return (
    <div className="editorial-page max-w-lg">
      <header className="mb-10">
        <p className="editorial-eyebrow">Your care workspace</p>
        <h1 className="editorial-title">Create your account.</h1>
        <p className="mt-4 text-slate-500">
          Keep your treatment planning in one place.
        </p>
      </header>
      {done ? (
        <div
          role="status"
          className="space-y-5 border-t border-slate-200/80 pt-6"
        >
          <h2 className="text-xl font-medium">Check your email.</h2>
          <p className="text-slate-500">
            Follow the confirmation link if required, then sign in.
          </p>
          <Link href="/login" className="editorial-button">
            Sign in →
          </Link>
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            try {
              const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  Object.fromEntries(new FormData(e.currentTarget)),
                ),
              });
              const data = await response.json();
              if (!response.ok)
                throw new Error(data.error || "Could not create account");
              setDone(true);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Try again");
            } finally {
              setBusy(false);
            }
          }}
        >
          {[
            ["name", "Full name", "text"],
            ["email", "Email", "email"],
            ["phone", "Phone", "tel"],
            ["country", "Country", "text"],
            ["password", "Password", "password"],
          ].map(([name, label, type]) => (
            <label key={name} className="block text-sm">
              {label}
              <input
                name={name}
                type={type}
                required
                minLength={name === "password" ? 8 : 1}
                maxLength={name === "email" ? 254 : 160}
                autoComplete={name === "password" ? "new-password" : name}
                className="editorial-field mt-2"
              />
            </label>
          ))}
          <label className="flex items-start gap-3 text-sm text-slate-500">
            <input required type="checkbox" className="mt-1" />I accept the{" "}
            <Link href="/terms-of-service" className="underline">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" className="underline">
              privacy policy
            </Link>
            .
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <button disabled={busy} className="editorial-button w-full">
            {busy ? "Creating account…" : "Create account →"}
          </button>
          <p className="text-sm text-slate-500">
            Already registered?{" "}
            <Link href="/login" className="text-[#0B5C4C]">
              Sign in
            </Link>
          </p>
          <Link
            href="/ccp"
            className="block border-t border-slate-200/80 pt-5 text-sm text-[#0B5C4C]"
          >
            Apply as a hospital or care partner →
          </Link>
        </form>
      )}
    </div>
  );
}
