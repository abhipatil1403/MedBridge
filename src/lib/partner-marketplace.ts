import { countryFor } from "./geography";
export const PARTNER_TYPES = [
  "Transport",
  "Travel agent",
  "Travel platform",
  "Accommodation",
  "Interpretation",
  "Rehabilitation",
  "Hospital",
  "Care coordination",
  "Other services",
];
export const SERVICE_CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "SAR",
  "SGD",
  "BDT",
  "KES",
  "NGN",
  "RUB",
];
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
export function safeServiceUrl(value: unknown) {
  const input = text(value, 1000);
  if (!input) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password)
      throw Error();
    return url.toString();
  } catch {
    throw Error("Use a full HTTPS website or booking URL.");
  }
}
export function businessInput(b: any) {
  const data = {
    name: text(b.name, 160),
    category: text(b.category, 80),
    city: text(b.city, 160),
    description: text(b.description, 3000),
    website: safeServiceUrl(b.website),
  };
  if (
    data.name.length < 3 ||
    !PARTNER_TYPES.includes(data.category) ||
    !data.city ||
    data.description.length < 20 ||
    b.consent !== true
  )
    throw Error(
      "Add your business details, services and consent to verification.",
    );
  return data;
}
export function listingInput(b: any) {
  const data = {
    title: text(b.title, 160),
    description: text(b.description, 2000),
    category: text(b.category, 80),
    city: text(b.city, 160),
    country: countryFor(b.country)?.name || "",
    price: b.price === "" || b.price == null ? null : Number(b.price),
    currency: text(b.currency, 3),
    price_unit: text(b.price_unit, 60) || "per service",
    booking_url: safeServiceUrl(b.booking_url),
    coupon_code: text(b.coupon_code, 50) || null,
    offer_terms: text(b.offer_terms, 1000) || null,
    offer_expires_at: b.offer_expires_at
      ? new Date(b.offer_expires_at).toISOString()
      : null,
  };
  if (
    data.title.length < 3 ||
    data.description.length < 20 ||
    !PARTNER_TYPES.includes(data.category) ||
    !data.city ||
    !data.country ||
    !SERVICE_CURRENCIES.includes(data.currency) ||
    (data.price !== null &&
      (!Number.isFinite(data.price) ||
        data.price < 0 ||
        data.price > 100000000))
  )
    throw Error(
      "Complete the service details and enter a valid rate or leave the rate blank for a quote.",
    );
  if (
    data.coupon_code &&
    (!data.offer_terms ||
      !data.offer_expires_at ||
      Date.parse(data.offer_expires_at) <= Date.now())
  )
    throw Error("Offers need clear terms and a future expiry date.");
  if (!data.coupon_code) {
    data.offer_terms = null;
    data.offer_expires_at = null;
  }
  return data;
}
