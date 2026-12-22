"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { ActionLabel } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import {
  TranslatedText,
  LocalizedInput,
  LocalizedTextarea,
} from "@/components/translated-text";
import { useState } from "react";
export function PartnerApplicationForm() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  return reference ? (
    <div role="status" className="border-t border-slate-200/80 pt-6">
      <h2 className="text-2xl font-medium">
        <TranslatedText text={"Application received."} />
      </h2>
      <p className="mt-4 text-slate-500">
        <TranslatedText text={"Your application is pending review."} />
      </p>
      <p className="mt-5 font-mono text-sm">{reference}</p>
      <button
        className="mt-6 text-sm text-[#0B5C4C] underline"
        onClick={() => setReference("")}
      >
        <TranslatedText text={"Submit another application"} />
      </button>
    </div>
  ) : (
    <form
      className="space-y-5 border-t border-slate-200/80 pt-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          const body = Object.fromEntries(new FormData(e.currentTarget));
          const response = await fetch("/api/partner-applications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data = await response.json();
          if (!response.ok)
            throw new Error(data.error || "Application could not be saved");
          setReference(data.id);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Please try again");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {[
          ["applicant_name", "Your name", "text"],
          ["organization_name", "Organization", "text"],
          ["email", "Work email", "email"],
          ["phone", "Phone", "tel"],
          ["city", "Service city", "text"],
          ["country", "Country", "text"],
        ].map(([name, label, type]) => (
          <label key={name} className="text-sm">
            {label}
            <LocalizedInput
              name={name}
              type={type}
              required
              maxLength={name === "email" ? 254 : 160}
              className="editorial-field mt-2"
            />
          </label>
        ))}
      </div>
      <label className="block text-sm">
        <TranslatedText text={"Partner type"} />
        <select name="partner_type" required className="editorial-field mt-2">
          {[
            "Transport",
            "Interpretation",
            "Accommodation",
            "Hospital",
            "Care coordination",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <TranslatedText text={"Services & credentials"} />
        <LocalizedTextarea
          name="services"
          required
          minLength={20}
          maxLength={3000}
          rows={4}
          className="editorial-field mt-2"
        />
      </label>
      <label className="flex items-start gap-3 text-sm text-slate-500">
        <LocalizedInput
          type="checkbox"
          name="consent"
          value="yes"
          required
          className="mt-1"
        />
        <TranslatedText
          text={
            "I consent to credential verification and processing these details for this application."
          }
        />
      </label>
      {error && (
        <FeedbackMessage role="alert" className="text-sm text-red-700">
          {error}
        </FeedbackMessage>
      )}
      <button disabled={busy} className="editorial-button">
        <ActionLabel>{busy ? uiLabel("Submitting…") : uiLabel("Submit application →")}</ActionLabel>
      </button>
    </form>
  );
}
