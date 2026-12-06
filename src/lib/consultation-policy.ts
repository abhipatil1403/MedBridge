import { createHmac, timingSafeEqual } from "node:crypto";
export class ConsultationError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export const consultUuid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
    v,
  );
export function validStart(value: unknown, now = Date.now()) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  )
    throw new ConsultationError("Choose a date, time and timezone.");
  const ms = Date.parse(value);
  if (
    !Number.isFinite(ms) ||
    ms < now + 5 * 60_000 ||
    ms > now + 180 * 86400_000
  )
    throw new ConsultationError(
      "Choose a time at least 5 minutes from now and within 180 days.",
    );
  return new Date(ms).toISOString();
}
export {
  mayReadClinicalDetails,
  mayCompleteConsultation,
  mayManageConsultation,
  mayReadConsultation,
  mayJoinConsultation,
  roomWindow,
} from "./consultation-client-policy";
export function verifyHmac(
  message: string,
  signature: unknown,
  secret: string,
) {
  if (
    !secret ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  )
    return false;
  const expected = createHmac("sha256", secret).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
export function moneyInr(usd: unknown, rate: unknown) {
  const value = Number(usd),
    fx = Number(rate);
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(fx) || fx <= 0)
    throw new ConsultationError(
      "The consultation fee is not ready for payment. Ask your provider to confirm it.",
    );
  const amount = Math.round(value * fx * 100);
  if (amount < 100 || amount > 50_000_000)
    throw new ConsultationError(
      "This fee cannot be paid online. Contact the care team.",
    );
  return amount;
}
export function utcCalendar(c: any, base: string) {
  const date = (s: string) =>
    new Date(s)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const start = c.starts_at;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MedBridge//Consultations//EN",
    "BEGIN:VEVENT",
    `UID:${c.id}@medbridge`,
    `DTSTAMP:${date(new Date().toISOString())}`,
    `DTSTART:${date(start)}`,
    `DTEND:${date(new Date(Date.parse(start) + (c.duration_minutes || 30) * 60_000).toISOString())}`,
    "SUMMARY:MedBridge video consultation",
    `URL:${base}/consultations/${c.id}`,
    `DESCRIPTION:Sign in to your MedBridge account to join. ${base}/consultations/${c.id}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Consultation starts in 10 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Prefer a valid configured origin, then the actual deployment origin. Never put credentials in appointment URLs. */
export function consultationOrigin(
  configured?: string,
  deployment?: string,
  production = true,
) {
  for (const raw of [
    configured,
    deployment,
    "https://medbridge-five-eta.vercel.app",
  ]) {
    if (!raw) continue;
    try {
      const value = raw.trim().replace(/^["']|["']$/g, "");
      const url = new URL(
        /^https?:\/\//i.test(value) ? value : "https://" + value,
      );
      if (
        url.username ||
        url.password ||
        (!url.hostname.includes(".") && url.hostname !== "localhost")
      )
        continue;
      if (
        url.protocol === "https:" ||
        (!production &&
          url.protocol === "http:" &&
          url.hostname === "localhost")
      )
        return url.origin;
    } catch {}
  }
  return "https://medbridge-five-eta.vercel.app";
}
