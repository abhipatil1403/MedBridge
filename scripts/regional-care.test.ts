import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COUNTRIES,
  countryFor,
  countryFromTimezone,
  regionalPreferences,
  localDateToUtc,
  utcToLocalInput,
  formatZonedTime,
  normalizePhone,
} from "../src/lib/geography";
import {
  checkoutAmount,
  enabledCheckoutCurrencies,
} from "../src/lib/checkout-currency";
import {
  businessInput,
  listingInput,
  safeServiceUrl,
} from "../src/lib/partner-marketplace";
import { reportGuidance, reportRelevance } from "../src/lib/report-guidance";

test("country selection covers the world, supports calling codes and recognises existing stored names", () => {
  assert.ok(COUNTRIES.length >= 249);
  assert.equal(countryFor("India")?.code, "IN");
  assert.equal(countryFor("US")?.dial, "+1");
  assert.equal(countryFor("United Kingdom")?.dial, "+44");
  assert.equal(countryFor("sg")?.dial, "+65");
  assert.equal(countryFor("uk")?.code, "GB");
  assert.equal(countryFor("Turkey")?.code, "TR");
  assert.equal(countryFor("not-a-country"), undefined);
  assert.equal(normalizePhone("2025550123", "US"), "+12025550123");
  assert.equal(normalizePhone("+919876543210", "IN"), "+919876543210");
  assert.throws(() => normalizePhone("123", "IN"));
});
test("an 8am India appointment is the previous evening for a US patient, and stored instants do not change", () => {
  const instant = localDateToUtc("2030-01-01T08:00", "Asia/Kolkata");
  assert.equal(instant, "2030-01-01T02:30:00Z");
  assert.equal(
    utcToLocalInput(instant, "America/New_York"),
    "2029-12-31T21:30",
  );
  assert.equal(utcToLocalInput(instant, "Asia/Kolkata"), "2030-01-01T08:00");
  assert.match(
    formatZonedTime(instant, "America/New_York"),
    /America\/New_York/,
  );
  assert.throws(
    () => localDateToUtc("2030-03-10T02:30", "America/New_York"),
    /clock changes/,
  );
  assert.throws(
    () => localDateToUtc("2030-11-03T01:30", "America/New_York"),
    /clock changes/,
  );
  assert.throws(() => localDateToUtc("2030-01-01T08:00", "bad/timezone"));
  assert.ok((countryFor("US")?.timezones.length || 0) > 1);
  assert.equal(countryFromTimezone("America/New_York")?.code, "US");
});
test("location suggestions map currencies beyond the original flags and preserve supported browser language", () => {
  assert.equal(regionalPreferences("SG").currency, "SGD");
  assert.equal(regionalPreferences("SE").currency, "SEK");
  assert.equal(regionalPreferences("UZ").currency, "UZS");
  assert.equal(regionalPreferences("JP").currency, "JPY");
  assert.equal(regionalPreferences("DE").language, "de");
  assert.equal(regionalPreferences("IN", "en-US").currency, "INR");
  assert.equal(regionalPreferences("AE", "fr-FR").language, "fr");
});
test("checkout amount is computed from the server fee and FX rate, with a merchant currency allowlist", () => {
  assert.deepEqual(enabledCheckoutCurrencies("USD,EUR,BOGUS,USD"), [
    "INR",
    "USD",
    "EUR",
  ]);
  assert.equal(checkoutAmount(45, 1), 4500);
  assert.equal(checkoutAmount(45, 93.25), 419625);
  assert.throws(() => checkoutAmount(-1, 1));
  assert.throws(() => checkoutAmount(45, NaN));
  assert.throws(() => checkoutAmount(45, 0));
});
test("partner listings require real rates, valid countries, HTTPS links and complete offer terms", () => {
  const service = {
    title: "Airport transfer",
    description: "Private car transfer including driver and airport pickup.",
    category: "Transport",
    city: "Delhi",
    country: "IN",
    price: "1200",
    currency: "INR",
    price_unit: "per trip",
  };
  assert.equal(listingInput(service).country, "India");
  assert.equal(listingInput({ ...service, price: "" }).price, null);
  assert.throws(() => listingInput({ ...service, price: -1 }));
  assert.throws(() =>
    listingInput({ ...service, booking_url: "javascript:alert(1)" }),
  );
  assert.throws(() => listingInput({ ...service, country: "made up" }));
  assert.throws(() => listingInput({ ...service, coupon_code: "SAVE10" }));
  assert.throws(() =>
    listingInput({
      ...service,
      coupon_code: "SAVE10",
      offer_terms: "Valid for a new booking",
      offer_expires_at: "2000-01-01",
    }),
  );
  assert.equal(
    listingInput({
      ...service,
      coupon_code: "SAVE10",
      offer_terms: "One use per customer; airport pickup only.",
      offer_expires_at: "2099-01-01",
    }).coupon_code,
    "SAVE10",
  );
  assert.throws(() => safeServiceUrl("https://user:password@example.test"));
  assert.throws(() =>
    businessInput({
      name: "Test",
      category: "Transport",
      city: "Delhi",
      description: "A verified transport business",
      consent: false,
    }),
  );
});
test("optional report suggestions use relevant record types and saved metadata, without requiring new tests", () => {
  assert.match(reportGuidance("kidney specialist").title, /Kidney/);
  assert.match(reportGuidance("knee replacement").title, /joint/);
  assert.match(reportGuidance("chest treatment").title, /Heart/);
  assert.equal(
    reportRelevance(
      {
        label: "Kidney review",
        group_name: "My kidney records",
        tags: ["kidney"],
        description: "Existing reports",
      },
      "kidney consultation",
    ),
    1,
  );
});
