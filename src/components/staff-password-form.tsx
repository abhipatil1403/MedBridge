"use client";
import {FeedbackMessage} from "@/components/feedback";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/language-context";
export function StaffPasswordForm() {
  const { t } = useLanguage(),
    router = useRouter();
  const [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="space-y-5 max-w-md"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const r = await fetch("/api/auth/staff-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          const d = await r.json();
          if (!r.ok) throw Error(d.error);
          router.replace("/provider");
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
      <label className="block">
        {t("New password")}
        <input
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          className="editorial-field mt-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <p className="ai-small">
        {t("Use at least 12 characters for your specialist account.")}
      </p>
      <button className="editorial-button" disabled={busy}>
        {t(busy ? "Saving…" : "Save password and open appointments")}
      </button>
    </form>
  );
}
