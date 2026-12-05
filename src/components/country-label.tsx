"use client";
import { CurrencyFlag } from "./currency-flag";
import { TranslatedText } from "./translated-text";

const flags: Record<string, string> = {
  India: "INR",
  "United States": "USD",
  "United Kingdom": "GBP",
  UAE: "AED",
  "United Arab Emirates": "AED",
  Singapore: "SGD",
};
export function CountryLabel({ name }: { name: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {flags[name] && <CurrencyFlag code={flags[name]} />}
      <span className="min-w-0">
        <TranslatedText text={name} />
      </span>
    </span>
  );
}
