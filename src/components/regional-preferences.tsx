"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MapPin, X } from "@/components/ui-icons";
import {
  useCurrency,
  type SupportedCurrency,
} from "@/context/currency-context";
import { useLanguage } from "@/context/language-context";
import { countryFor, regionalPreferences } from "@/lib/geography";
import { languages, type Language } from "@/lib/languages";
import { detectCountry } from "./country-fields";
import { responseJson } from "@/lib/http-response";
export function RegionalPreferences() {
  const {t:uiLabel}=useInterfaceLanguage();
  const pathname = usePathname(),
    { setCurrency, currencies } = useCurrency(),
    { setLanguage } = useLanguage();
  const hydrated = useRef("");
  const [suggestion, setSuggestion] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (["/signup", "/login"].includes(pathname)) return;
    let active = true;
    fetch("/api/auth/current-user", { cache: "no-store" })
      .then((r) => r.json())
      .then(async (d) => {
        const p = d.profile;
        if (!p?.is_active || !active) return;
        if (hydrated.current !== p.id) {
          hydrated.current = p.id;
          if (
            p.preferred_currency &&
            currencies.some((c) => c.code === p.preferred_currency)
          )
            setCurrency(p.preferred_currency);
          const language = languages.find(
            (l) =>
              l.code === p.preferred_language ||
              l.name === p.preferred_language,
          );
          if (language) await setLanguage(language.code);
        }
        if (
          p.region_preferences_reviewed_at ||
          sessionStorage.getItem("region-reviewed:" + p.id)
        )
          return;
        const location = await detectCountry().catch(() => null);
        if (!active || !location?.country) return;
        const choices = regionalPreferences(
          location.country,
          navigator.language,
        );
        setSuggestion({
          id: p.id,
          ...location,
          ...choices,
          saveTimezone: !p.timezone,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);
  async function save(apply: boolean) {
    if (!suggestion || busy) return;
    setBusy(true);
    setError("");
    try {
      if (apply && suggestion.language !== "en") {
        const locale = await fetch("/locales/" + suggestion.language + ".json");
        if (!locale.ok)
          throw Error(
            "The suggested language is unavailable. Keep your current preferences or choose another language.",
          );
      }
      await responseJson(
        await fetch("/api/profile/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewed: true,
            ...(apply
              ? {
                  currency: suggestion.currency,
                  language: suggestion.language,
                  ...(suggestion.saveTimezone
                    ? { timezone: suggestion.timezone }
                    : {}),
                }
              : {}),
          }),
        }),
      );
      if (apply) {
        setCurrency(suggestion.currency as SupportedCurrency);
        await setLanguage(suggestion.language as Language);
      }
      sessionStorage.setItem("region-reviewed:" + suggestion.id, "yes");
      setSuggestion(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!suggestion) return null;
  return (
    <aside
      aria-label={uiLabel("Suggested regional preferences")}
      className="fixed end-4 top-20 z-[90] w-[min(360px,calc(100vw-32px))] rounded-2xl border border-[#c9ddd0] bg-white p-5 shadow-lg"
    >
      <button
        type="button"
        aria-label={uiLabel("Keep current preferences")}
        className="absolute end-3 top-3 p-1 text-slate-500"
        onClick={() => void save(false)}
        disabled={busy}
      >
        <X size={18} />
      </button>
      <MapPin size={24} className="mb-3 text-[#0b5c4c]" />
      <h2 className="text-base font-medium">
        <UiCopy value="Make MedBridge feel closer to home."/>
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        <UiCopy value="Your"/> {suggestion.source} <UiCopy value="suggests you are in"/>{" "}
        {countryFor(suggestion.country)?.name}. Use {suggestion.currency} <UiCopy value="and"/>{" "}
        {languages.find((l) => l.code === suggestion.language)?.name}?
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        {suggestion.saveTimezone
          ? "Your device timezone, " +
            suggestion.timezone +
            ", will also be saved. "
          : ""}
        <UiCopy value="Your registered country and phone number stay unchanged. You can change display preferences anytime."/>
      </p>
      {error && (
        <FeedbackMessage
          role="alert"
          className="mt-2 text-sm text-rose-700"
        >
          {error}
        </FeedbackMessage>
      )}
      <div className="mt-4 flex gap-3">
        <button
          className="editorial-button"
          disabled={busy}
          onClick={() => void save(true)}
        >
          {busy ? uiLabel("Saving…") : uiLabel("Apply preferences")}
        </button>
        <button
          className="text-sm text-slate-600"
          disabled={busy}
          onClick={() => void save(false)}
        >
          <UiCopy value="Not now"/>
        </button>
      </div>
    </aside>
  );
}
