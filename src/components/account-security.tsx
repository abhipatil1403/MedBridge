"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/language-context";
export function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const { t } = useLanguage();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="auth-page">
      <header className="auth-heading">
        <h1 className="text-3xl font-medium tracking-tight">
          {t(reset ? "Choose a new password" : "Recover your account")}
        </h1>
      </header>
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            const data = new FormData(e.currentTarget);
            if (reset) {
              const password = String(data.get("password"));
              if (password !== data.get("confirm"))
                throw Error("Passwords do not match.");
              const client = createClient();
              const { data: session } = await client.auth.getUser();
              if (!session.user)
                throw Error("Open the link from your recovery email first.");
              const { error } = await client.auth.updateUser({ password });
              if (error) throw error;
              await client.auth.signOut({ scope: "global" });
              window.location.assign("/login");
            } else {
              const r = await fetch("/api/auth/recovery", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: data.get("email") }),
              });
              const b = await r.json();
              if (!r.ok) throw Error(b.error);
              setMessage(b.message);
            }
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {reset ? (
          <>
            <label>
              {t("New password")}
              <input
                className="editorial-field mt-2"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={160}
                required
              />
            </label>
            <label>
              {t("Confirm password")}
              <input
                className="editorial-field mt-2"
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
          </>
        ) : (
          <label>
            {t("Email")}
            <input
              className="editorial-field mt-2"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>
        )}
        <button className="editorial-button" disabled={busy}>
          {t(
            busy
              ? "Please wait…"
              : reset
                ? "Save password"
                : "Send recovery link",
          )}
        </button>
        <p role="status" className="text-sm leading-6">
          {t(message)}
        </p>
        <a href="/login" className="text-sm text-[#0b5c4c]">
          {t("Back to sign in")}
        </a>
      </form>
    </div>
  );
}
export function AccountSecurity() {
  const { t } = useLanguage();
  const [factors, setFactors] = useState<any[]>([]),
    [enroll, setEnroll] = useState<any>(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const client = createClient();
  async function load() {
    const r = await client.auth.mfa.listFactors();
    if (r.error) setMessage(r.error.message);
    else setFactors(r.data.totp);
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <div className="space-y-8 max-w-2xl">
      <section className="readiness-card">
        <h2>{t("Two-step verification")}</h2>
        <p>
          {t(
            "Use an authenticator app to protect your account. Staff access can require this extra verification.",
          )}
        </p>
        {factors.map((f) => (
          <div
            key={f.id}
            className="mt-4 flex items-center justify-between gap-3"
          >
            <span>
              {t("Authenticator")} · {f.status}
            </span>
            <button
              className="editorial-button-secondary"
              onClick={async () => {
                const r = await client.auth.mfa.unenroll({ factorId: f.id });
                setMessage(r.error?.message || "Authenticator removed.");
                await load();
              }}
            >
              {t("Remove")}
            </button>
          </div>
        ))}
        {!enroll && (
          <button
            className="editorial-button mt-5"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await client.auth.mfa.enroll({
                factorType: "totp",
                friendlyName: "MedBridge authenticator",
              });
              setBusy(false);
              if (r.error) setMessage(r.error.message);
              else setEnroll(r.data);
            }}
          >
            {t("Add authenticator")}
          </button>
        )}
        {enroll && (
          <div className="mt-5">
            <img
              alt={t("Scan with your authenticator app")}
              src={enroll.totp.qr_code}
              className="w-48 h-48"
            />
            <p className="break-all text-sm">{enroll.totp.secret}</p>
          </div>
        )}
        {(enroll || factors.some((f) => f.status === "verified")) && (
          <form
            className="mt-5 flex flex-wrap gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const code = String(new FormData(e.currentTarget).get("code"));
              const factorId =
                enroll?.id || factors.find((f) => f.status === "verified")?.id;
              const r = await client.auth.mfa.challengeAndVerify({
                factorId,
                code,
              });
              setBusy(false);
              setMessage(
                r.error?.message ||
                  "Verification complete. You can return to your workspace.",
              );
              if (!r.error) {
                setEnroll(null);
                await load();
                window.location.assign("/profile");
              }
            }}
          >
            <label>
              {t("Six-digit code")}
              <input
                className="editorial-field mt-2"
                name="code"
                pattern="[0-9]{6}"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
              />
            </label>
            <button className="editorial-button self-end" disabled={busy}>
              {t("Verify")}
            </button>
          </form>
        )}
      </section>
      <section className="readiness-card">
        <h2>{t("Password and sessions")}</h2>
        <a className="editorial-button-secondary mt-4" href="/reset-password">
          {t("Change password")}
        </a>
        <button
          className="editorial-button-secondary mt-4 ms-3"
          onClick={async () => {
            await client.auth.signOut({ scope: "global" });
            window.location.assign("/login");
          }}
        >
          {t("Sign out on all devices")}
        </button>
      </section>
      <p role="status">{t(message)}</p>
    </div>
  );
}
