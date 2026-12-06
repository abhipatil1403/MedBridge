"use client";
import {
  COUNTRIES,
  TIMEZONES,
  browserTimezone,
  countryFor,
  validTimezone,
} from "@/lib/geography";
import { SearchableSelect } from "./searchable-select";
export function CountrySelect({
  value,
  onChange,
  name = "country",
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  name?: string;
  disabled?: boolean;
}) {
  return (
    <SearchableSelect
      label="Country"
      name={name}
      value={countryFor(value)?.code || value}
      onChange={onChange}
      disabled={disabled}
      required
      placeholder="Choose your country"
      options={COUNTRIES.map((c) => ({
        value: c.code,
        label: c.name,
        search: c.dial,
      }))}
    />
  );
}
export function TimezoneSelect({
  value,
  onChange,
  name = "timezone",
}: {
  value: string;
  onChange: (value: string) => void;
  name?: string;
}) {
  return (
    <SearchableSelect
      label="Timezone"
      name={name}
      value={value}
      onChange={onChange}
      placeholder="Choose your timezone"
      options={[
        ...new Set([...(validTimezone(value) ? [value] : []), ...TIMEZONES]),
      ]
        .sort()
        .map((z) => ({
          value: z,
          label: z.replaceAll("_", " "),
        }))}
    />
  );
}
export async function detectCountry(useGps = false) {
  const timezone = browserTimezone();
  if (useGps) {
    if (!navigator.geolocation)
      throw Error("Location is unavailable. Choose your country manually.");
    const position = await new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 12000,
        maximumAge: 300000,
        enableHighAccuracy: false,
      }),
    );
    const r = await fetch("/api/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        timezone,
      }),
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    return d;
  }
  const r = await fetch(
    "/api/location?timezone=" + encodeURIComponent(timezone),
  );
  if (!r.ok) throw Error("Location could not be detected.");
  return r.json();
}
