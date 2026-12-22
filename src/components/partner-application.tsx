"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow, ActionLabel } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CountrySelect, TimezoneSelect, detectCountry } from "./country-fields";
import { COUNTRIES, browserTimezone, countryFor } from "@/lib/geography";
import { PARTNER_TYPES } from "@/lib/partner-marketplace";
import { SearchableSelect } from "./searchable-select";
import { responseJson } from "@/lib/http-response";
const serviceHints: Record<string, string> = {
  Hospital: "Which departments and treatments do you offer? Include your location and accreditations.",
  "Travel agent": "Tell us which routes you cover and how you handle changes to travel dates.",
  "Travel platform": "Describe your booking options, destinations and traveller support.",
  Transport: "List pickup areas, vehicle types and wheelchair access.",
  Accommodation: "Describe your rooms, nearby hospitals and accessibility features.",
  Interpretation: "List language pairs, qualifications and whether you work online or in person.",
  Rehabilitation: "Describe your programmes, therapist credentials and follow-up options.",
  "Care coordination": "Describe your service area and how you coordinate patient care.",
};

export function PartnerApplication({
  profile,
  onSaved,
  category,
  onCategoryChange,
  description,
  onDescriptionChange,
}: {
  profile?: any;
  category?: string;
  description?: string;
  onDescriptionChange?: (value: string) => void;
  onCategoryChange?: (value: string) => void;
  onSaved?: () => void;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [country, setCountry] = useState(
      profile?.country_code || profile?.country || "",
    ),
    [phoneCountry, setPhoneCountry] = useState(""),
    [zone, setZone] = useState(profile?.timezone || "UTC"),
    [phone, setPhone] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(false),
    [locating, setLocating] = useState(false),
    [locationNote, setLocationNote] = useState("");
  const countryEdited = useRef(false);
  useEffect(() => {
    if (!profile?.timezone) setZone(browserTimezone());
    if (!profile)
      void detectCountry()
        .then((d) => {
          if (d.country && !countryEdited.current) {
            setCountry(d.country);
            setPhoneCountry(d.country);
            setLocationNote(
              "Suggested from your " +
                d.source +
                ". Review your country and calling code before registering.",
            );
          }
        })
        .catch(() => {});
  }, []);
  if (profile && profile.role !== "local_partner")
    return (
      <section className="rounded-2xl border border-slate-200 bg-[#f5f8f6] p-6">
        <h2 className="text-xl font-medium"><UiCopy value="Use a dedicated partner account"/></h2>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          <UiCopy value="You are signed in to your"/> {profile.role.replaceAll("_", " ")} <UiCopy value="account. Patient and staff access stays separate from business listings. Use a different business email to create your partner account."/>
        </p>
        <button
          className="editorial-button-outline mt-5"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const r = await fetch("/api/auth/logout", { method: "POST" });
              if (!r.ok) throw Error("We could not switch accounts. Please try again.");
              const query = category ? "?service=" + encodeURIComponent(category) : "";
              window.location.assign("/partner-with-us" + query + "#apply");
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}
        >
          {busy ? uiLabel("Switching accounts…") : uiLabel("Sign out and create a partner account")}
        </button>
        {error && <FeedbackMessage role="alert" className="mt-4 text-sm text-rose-700">{error}</FeedbackMessage>}
      </section>
    );
  if (done)
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#dce6df] bg-[#f2f6f3] p-6"
      >
        <h2 className="text-xl font-medium"><UiCopy value="Your application is saved."/></h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          <UiCopy value="Check your email to confirm your account if requested, then sign in to your partner dashboard. You can prepare service listings while your business is reviewed. Services become public only after approval."/>
        </p>
        <Link
          href="/login?next=/partner/services"
          className="editorial-button mt-5"
        >
          <UiCopy value="Open partner sign-in"/> <ActionArrow />
        </Link>
      </div>
    );
  return (
    <form
      id="apply"
      className={category ? "space-y-5" : "space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const b = Object.fromEntries(new FormData(e.currentTarget));
          const r = await responseJson(
            await fetch(profile ? "/api/partners" : "/api/partners/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...b,
                action: "apply",
                country,
                timezone: zone,
                phone:
                  profile?.phone ||
                  (phone.startsWith("+")
                    ? phone
                    : (countryFor(phoneCountry)?.dial || "") + phone),
                consent: b.consent === "yes",
              }),
            }),
          );
          if (r.redirectUrl) {
            window.location.assign(r.redirectUrl);
            return;
          }
          if (onSaved) onSaved();
          else setDone(true);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {category ? (
        <p className="text-sm leading-6 text-slate-600">
          {serviceHints[category] || "Tell us how you support patients travelling to India."}
        </p>
      ) : (
        <h2 className="text-2xl font-medium tracking-tight">
          {profile ? uiLabel("List your business") : uiLabel("Create your partner workspace")}
        </h2>
      )}
      {!profile && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <UiCopy value="Your full name"/>
              <input
                name="applicant_name"
                required
                maxLength={160}
                autoComplete="name"
                className="editorial-field mt-2"
              />
            </label>
            <label className="text-sm">
              <UiCopy value="Business email"/>
              <input
                name="email"
                required
                type="email"
                autoComplete="email"
                className="editorial-field mt-2"
              />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 text-sm sm:col-span-2">
              <UiCopy value="Country"/>
              <CountrySelect
                value={country}
                onChange={(code) => {
                  countryEdited.current = true;
                  setCountry(code);
                  setPhoneCountry(code);
                }}
              />
            </div>
            <label className="text-sm sm:col-span-2 min-w-0">
              <UiCopy value="Phone"/>
              <div className="phone-field-row">
                <SearchableSelect
                  label="Calling code"
                  displayValue={countryFor(phoneCountry)?.dial}
                  value={phoneCountry}
                  onChange={(code) => {
                    countryEdited.current = true;
                    setPhoneCountry(code);
                  }}
                  placeholder="Code"
                  options={COUNTRIES.filter((c) => c.dial).map((c) => ({
                    value: c.code,
                    label: c.dial + " · " + c.code,
                    search: c.name,
                  }))}
                />
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="editorial-field"
                  autoComplete="tel-national"
                />
              </div>
            </label>
          </div>
          <label className="block text-sm">
            <UiCopy value="Create a password"/>
            <input
              name="password"
              required
              type="password"
              minLength={8}
              maxLength={160}
              autoComplete="new-password"
              className="editorial-field mt-2"
            />
          </label>
          <div className="space-y-2 text-sm">
            <UiCopy value="Your timezone"/>
            <TimezoneSelect value={zone} onChange={setZone} />
          </div>
          <button
            type="button"
            className="text-start text-sm text-[#0b5c4c]"
            disabled={busy || locating}
            onClick={async () => {
              setLocating(true);
              try {
                const d = await detectCountry(true);
                if (!d.country) throw Error("Location unavailable");
                setCountry(d.country);
                setPhoneCountry(d.country);
                setZone(d.timezone);
                setLocationNote(
                  "Country and calling code filled from your location. Review them before registering. Precise coordinates are not saved.",
                );
              } catch {
                setLocationNote(
                  "Location was unavailable or not permitted. Choose your country and calling code manually.",
                );
              } finally {
                setLocating(false);
              }
            }}
          >
            {locating
              ? uiLabel("Checking location…")
              : "Use my location to fill country & calling code"}
          </button>
          {locationNote && (
            <p role="status" className="text-xs leading-6 text-slate-500">
              {locationNote}
            </p>
          )}
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          <UiCopy value="Business / organization name"/>
          <input
            required
            name="name"
            minLength={3}
            maxLength={160}
            className="editorial-field mt-2"
          />
        </label>
        <label className="text-sm">
          <UiCopy value="Service type"/>
          <select
            name="category"
            value={category}
            onChange={(event) => onCategoryChange?.(event.target.value)}
            className="editorial-field mt-2"
          >
            {PARTNER_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <UiCopy value="Main city / service area"/>
          <input
            required
            name="city"
            maxLength={160}
            className="editorial-field mt-2"
          />
        </label>
        <label className="text-sm">
          <UiCopy value="Website"/> <span className="text-slate-500"><UiCopy value="(optional)"/></span>
          <input
            name="website"
            type="url"
            placeholder={uiLabel("https://")}
            className="editorial-field mt-2"
          />
        </label>
      </div>
      <label className="block text-sm">
        <UiCopy value="Services and credentials"/>
        <textarea
          required
          name="description"
          value={description}
          onChange={event => onDescriptionChange?.(event.target.value)}
          rows={4}
          minLength={20}
          maxLength={3000}
          className="editorial-field mt-2"
          placeholder={uiLabel("Describe what you provide, where you operate and the credentials our review team should check.")}
        />
      </label>
      {category && <p className="text-xs leading-5 text-slate-500">
        <UiCopy value="We agree commercial terms individually. A listing does not imply a technical integration or endorsement."/>
      </p>}
      <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
        <input
          type="checkbox"
          name="consent"
          value="yes"
          required
          className="mt-1"
        />
        <UiCopy value="I am authorized to represent this business and consent to credential checks and processing these details for this application. I agree to the"/>{" "}
        <Link href="/terms-of-service" className="underline">
          <UiCopy value="platform terms"/>
        </Link>
        .
      </label>
      {error && (
        <FeedbackMessage role="alert" className="text-sm text-rose-700">
          {error}
        </FeedbackMessage>
      )}
      <button className="editorial-button w-full" disabled={busy}>
        <ActionLabel>{busy ? uiLabel("Saving your application…") : uiLabel("Submit for review →")}</ActionLabel>
      </button>
      {!profile && (
        <p className="text-sm text-slate-500">
          <UiCopy value="Already a partner?"/>{" "}
          <Link className="text-[#0b5c4c]" href="/login?next=/partner/services">
            <UiCopy value="Sign in to your dashboard"/>
          </Link>
        </p>
      )}
    </form>
  );
}
