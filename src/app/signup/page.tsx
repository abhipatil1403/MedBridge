"use client";
import { PageHeading } from "@/components/page-heading";

import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useEffect, useState } from "react";
import Link from "@/components/workspace-link";
export default function Page() {
  const [next, setNext] = useState("");
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("next");
    if (
      value &&
      value.startsWith("/") &&
      !value.startsWith("//") &&
      !/[\\\u0000-\u0020]/.test(value)
    )
      setNext(value);
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  return (
    <div className="auth-page">
      <header className="auth-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Your care workspace"} />
        </p>
        <PageHeading>
          <TranslatedText text={"Create an account"} />
        </PageHeading>
        <p className="auth-description">
          <TranslatedText text={"Keep your treatment planning in one place."} />
        </p>
      </header>
      {done ? (
        <div
          role="status"
          className="space-y-5 border-t border-slate-200/80 pt-6"
        >
          <h2 className="text-xl font-medium">
            <TranslatedText text={"Check your email."} />
          </h2>
          <p className="text-slate-500">
            <TranslatedText
              text={"Follow the confirmation link if required, then sign in."}
            />
          </p>
          <Link
            href={"/login" + (next ? "?next=" + encodeURIComponent(next) : "")}
            className="editorial-button"
          >
            <TranslatedText text={"Sign in →"} />
          </Link>
        </div>
      ) : (
        <form
          className="auth-form"
          aria-busy={busy}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            try {
              const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                  next,
                }),
              });
              const data = await response.json();
              if (!response.ok)
                throw new Error(data.error || "Could not create account");
              if (data.redirectUrl) {
                window.location.replace(data.redirectUrl);
                return;
              }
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
            <label
              key={name}
              className={
                name === "phone" || name === "country"
                  ? "auth-half text-sm"
                  : "block text-sm"
              }
            >
              <TranslatedText text={label || ""} />
              <LocalizedInput
                name={name}
                type={type}
                required
                minLength={name === "password" ? 8 : 1}
                maxLength={name === "email" ? 254 : 160}
                autoComplete={
                  name === "password"
                    ? "new-password"
                    : name === "phone"
                      ? "tel"
                      : name === "country"
                        ? "country-name"
                        : name
                }
                readOnly={busy}
                placeholder={
                  name === "name"
                    ? "Your full name"
                    : name === "email"
                      ? "you@example.com"
                      : name === "phone"
                        ? "Include country code"
                        : name === "country"
                          ? "Your country"
                          : "At least 8 characters"
                }
                className="editorial-field mt-2"
              />
            </label>
          ))}
          <label className="auth-consent">
            <LocalizedInput required type="checkbox" disabled={busy} />
            <span>
              <TranslatedText text={"I accept the"} />{" "}
              <Link href="/terms-of-service" className="underline">
                <TranslatedText text={"terms"} />
              </Link>{" "}
              <TranslatedText text={"and"} />{" "}
              <Link href="/privacy-policy" className="underline">
                <TranslatedText text={"privacy policy"} />
              </Link>
              .
            </span>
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
            <TranslatedText text={"Already registered?"} />{" "}
            <Link
              href={
                "/login" + (next ? "?next=" + encodeURIComponent(next) : "")
              }
              className="text-[#0B5C4C]"
            >
              <TranslatedText text={"Sign in"} />
            </Link>
          </p>
          <Link
            href="/ccp"
            className="block border-t border-slate-200/80 pt-5 text-sm text-[#0B5C4C]"
          >
            <TranslatedText text={"Apply as a hospital or care partner →"} />
          </Link>
        </form>
      )}
    </div>
  );
}
