"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useState } from "react";
import { TimezoneSelect } from "./country-fields";
import { browserTimezone } from "@/lib/geography";
import { responseJson } from "@/lib/http-response";
export function TimezonePreference({ initial }: { initial?: string | null }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [zone, setZone] = useState(initial || "UTC"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (!initial) setZone(browserTimezone());
  }, [initial]);
  return (
    <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
      <h3 className="text-base font-medium"><UiCopy value="Appointment timezone"/></h3>
      <p className="text-sm leading-6 text-slate-500">
        <UiCopy value="Your timezone controls how your appointments are shown. Changing it changes the display of existing appointments, not their scheduled instant. Your registered country and phone stay unchanged."/>
      </p>
      <TimezoneSelect value={zone} onChange={setZone} />
      <button
        disabled={busy}
        className="editorial-button-outline"
        onClick={async () => {
          setBusy(true);
          setMessage("");
          try {
            await responseJson(
              await fetch("/api/profile/preferences", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ timezone: zone }),
              }),
            );
            setMessage("Appointment timezone saved.");
            window.dispatchEvent(new CustomEvent("medbridge_auth_changed"));
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? uiLabel("Saving…") : uiLabel("Save timezone")}
      </button>
      {message && (
        <FeedbackMessage role="status" className="text-sm text-slate-600">
          {message}
        </FeedbackMessage>
      )}
    </div>
  );
}
