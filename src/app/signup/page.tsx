"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionLabel } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { PageHeading } from "@/components/page-heading";

import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useEffect, useState, useRef } from "react";
import Link from "@/components/workspace-link";
import {
  CountrySelect,
  TimezoneSelect,
  detectCountry,
} from "@/components/country-fields";
import { SearchableSelect } from "@/components/searchable-select";
import { COUNTRIES, browserTimezone, countryFor } from "@/lib/geography";
export default function Page() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [next, setNext] = useState("");
  const [country, setCountry] = useState(""),
    [phoneCountry, setPhoneCountry] = useState(""),
    [phone, setPhone] = useState(""),
    [timezone, setTimezone] = useState("UTC"),
    [locating, setLocating] = useState(false),
    [locationNote, setLocationNote] = useState("");
  const countryEdited = useRef(false);
  useEffect(() => {
    setTimezone(browserTimezone());
    detectCountry()
      .then((d) => {
        if (d.country && !countryEdited.current) {
          setCountry(d.country);
          setPhoneCountry(d.country);
          setLocationNote(
            "Suggested from your " +
              d.source +
              ". Check or change these details before creating your account.",
          );
        }
      })
      .catch(() => {});
  }, []);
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
            ["password", "Password", "password"],
          ].map(([name, label, type]) => (
            <label key={name} className="block text-sm">
              <TranslatedText text={label || ""} />
              <LocalizedInput
                name={name}
                type={type}
                required
                minLength={name === "password" ? 8 : 1}
                maxLength={name === "email" ? 254 : 160}
                autoComplete={name === "password" ? "new-password" : name}
                readOnly={busy}
                placeholder={
                  name === "name"
                    ? "Your full name"
                    : name === "email"
                      ? "you@example.com"
                      : "At least 8 characters"
                }
                className="editorial-field mt-2"
              />
            </label>
          ))}
          <div className="space-y-2 text-sm">
            <span><UiCopy value="Country of residence"/></span>
            <CountrySelect
              value={country}
              onChange={(code) => {
                countryEdited.current = true;
                setCountry(code);
                setPhoneCountry(code);
              }}
              disabled={busy}
            />
          </div>
          <label className="auth-phone block text-sm">
            <UiCopy value="Phone number"/>
            <div className="phone-field-row">
              <SearchableSelect
                label="Calling code"
                displayValue={countryFor(phoneCountry)?.dial}
                value={phoneCountry}
                onChange={(code) => {
                  countryEdited.current = true;
                  setPhoneCountry(code);
                }}
                options={COUNTRIES.filter((c) => c.dial).map((c) => ({
                  value: c.code,
                  label: c.dial + " · " + c.code,
                  search: c.name,
                }))}
                placeholder="Code"
                disabled={busy}
              />
              <input
                type="tel"
                autoComplete="tel-national"
                required
                maxLength={25}
                className="editorial-field"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={uiLabel("Phone number")}
                readOnly={busy}
              />
            </div>
            <input
              type="hidden"
              name="phone"
              value={
                phone.startsWith("+")
                  ? phone
                  : (countryFor(phoneCountry)?.dial || "") + phone
              }
            />
          </label>
          <div className="space-y-2 text-sm">
            <span><UiCopy value="Your appointment timezone"/></span>
            <TimezoneSelect value={timezone} onChange={setTimezone} />
            <p className="text-xs leading-6 text-slate-500">
              <UiCopy value="Choose your actual timezone. Countries such as the US have several. Appointments will show your time and the specialist's time."/>
            </p>
          </div>
          <button
            type="button"
            className="text-start text-sm text-[#0b5c4c]"
            disabled={busy || locating}
            onClick={async () => {
              setLocating(true);
              try {
                const d = await detectCountry(true);
                if (!d.country)
                  throw Error("No country found. Please choose it manually.");
                setCountry(d.country);
                setPhoneCountry(d.country);
                setTimezone(d.timezone);
                setLocationNote(
                  "Country and calling code filled from your location. Review them before signup. Precise coordinates are not saved.",
                );
              } catch {
                setLocationNote(
                  "Location was unavailable or not permitted. You can choose your country and calling code manually.",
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
            <FeedbackMessage
              role="alert"
              className="text-sm text-red-700"
            >
              {error}
            </FeedbackMessage>
          )}
          <button disabled={busy} className="editorial-button w-full">
            <ActionLabel>{busy ? uiLabel("Creating account…") : uiLabel("Create account →")}</ActionLabel>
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
        </form>
      )}
    </div>
  );
}
