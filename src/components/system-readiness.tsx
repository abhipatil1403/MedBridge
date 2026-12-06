"use client";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import { useLanguage } from "@/context/language-context";
export function SystemReadiness() {
  const { t } = useLanguage(),
    [state, setState] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <section className="readiness-card">
      <h2>{t("Service connections & operational readiness")}</h2>
      <p>
        {t(
          "Check actual server connections without sending an email, charging a payment or starting a video meeting.",
        )}
      </p>
      <button
        className="editorial-button mt-4"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const r = await fetch("/api/workspace/system", {
              cache: "no-store",
            });
            const b = await r.json();
            if (!r.ok) throw Error(b.error);
            setState(b);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {t(busy ? "Checking connections…" : "Check connections")}
      </button>
      <FeedbackMessage role="status">{error}</FeedbackMessage>
      {state && (
        <>
          <p>{new Date(state.checkedAt).toLocaleString()}</p>
          <div className="readiness-grid mt-5">
            {Object.entries(state.checks).map(([name, v]) => (
              <div className="readiness-card" key={name}>
                <h2>{t(name)}</h2>
                {Object.entries(v as any).map(([key, value]) => (
                  <p key={key}>
                    <strong>{t(key.replace(/([A-Z])/g, " $1"))}: </strong>
                    {t(String(value).replace(/_/g, " "))}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
