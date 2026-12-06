import ct from "countries-and-timezones";
import {
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { Temporal } from "@js-temporal/polyfill";
import currencyRegions from "@/data/region-currencies.json";

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const COUNTRIES = [
  ...new Set([
    ...Object.keys(ct.getAllCountries()),
    ...currencyRegions.countries.map((c) => c.code),
  ]),
]
  .map((code) => ({
    code,
    name: names.of(code) || ct.getCountry(code)?.name || code,
    dial: isSupportedCountry(code as CountryCode)
      ? "+" + getCountryCallingCode(code as CountryCode)
      : "",
    timezones: ct.getCountry(code)?.timezones || [],
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
export function countryFor(value: unknown) {
  let input = typeof value === "string" ? value.trim().toLowerCase() : "";
  input =
    (
      { usa: "us", uk: "gb", uae: "ae", turkey: "tr" } as Record<string, string>
    )[input] || input;
  return COUNTRIES.find(
    (c) =>
      c.code.toLowerCase() === input ||
      c.name.toLowerCase() === input ||
      ct.getCountry(c.code)?.name.toLowerCase() === input,
  );
}
export function validTimezone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 100) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}
export function browserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}
export const TIMEZONES = [
  ...new Set(["UTC", ...Object.keys(ct.getAllTimezones())]),
].sort();
export function countryFromTimezone(zone: string) {
  const countries = ct.getTimezone(zone)?.countries || [];
  return countries.length === 1 ? countryFor(countries[0]) : undefined;
}
/** Country and timezone are separate: multi-zone countries never get an invented local time. */
export function localDateToUtc(value: string, zone: string) {
  if (!validTimezone(zone)) throw Error("Choose a valid timezone.");
  try {
    return Temporal.PlainDateTime.from(value)
      .toZonedDateTime(zone, { disambiguation: "reject" })
      .toInstant()
      .toString();
  } catch {
    throw Error(
      "This local time is ambiguous or unavailable because the clock changes. Choose another time.",
    );
  }
}
export function utcToLocalInput(value: string, zone: string) {
  return Temporal.Instant.from(value)
    .toZonedDateTimeISO(zone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}
export function formatZonedTime(
  value: string | null | undefined,
  zone: string,
) {
  if (!value || !Number.isFinite(Date.parse(value)))
    return "Time to be confirmed";
  const timezone = validTimezone(zone) ? zone : "UTC";
  return (
    new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(value)) +
    " · " +
    timezone
  );
}
export function normalizePhone(value: string, country: string) {
  const c = countryFor(country);
  const phone = parsePhoneNumberFromString(value, c?.code as CountryCode);
  if (!phone?.isPossible())
    throw Error(
      "Enter a valid phone number including its country calling code.",
    );
  return phone.number;
}

const ARABIC = "AE SA QA KW BH OM JO LB EG IQ MA DZ TN LY SD YE PS SY".split(
  " ",
);
const EURO =
  "AT BE CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES HR".split(" ");
export function regionalPreferences(code: string, browserLanguage = "en") {
  const currencies: Record<string, string> = {
    IN: "INR",
    US: "USD",
    GB: "GBP",
    AE: "AED",
    SA: "SAR",
    BD: "BDT",
    KE: "KES",
    NG: "NGN",
    RU: "RUB",
    SG: "SGD",
  };
  const languages: Record<string, string> = {
    IN: "hi",
    FR: "fr",
    DE: "de",
    RU: "ru",
    ES: "es",
    PT: "pt",
    BR: "pt",
    UZ: "uz",
    KG: "ky",
    SE: "sv",
    BD: "bn",
    KE: "sw",
  };
  const browser = browserLanguage.split("-")[0];
  const supported = [
    "en",
    "ar",
    "fr",
    "de",
    "ru",
    "es",
    "pt",
    "uz",
    "ky",
    "sv",
    "hi",
    "bn",
    "sw",
    "ha",
    "yo",
    "ig",
  ];
  return {
    currency:
      currencies[code] ||
      (currencyRegions.countryCurrencies as Record<string, string>)[code] ||
      (EURO.includes(code) ? "EUR" : "USD"),
    language:
      supported.includes(browser) && browser !== "en"
        ? browser
        : ARABIC.includes(code)
          ? "ar"
          : languages[code] || "en",
  };
}
