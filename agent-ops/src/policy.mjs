import { createHash } from "node:crypto";
import { z } from "zod";
export const uuid = z.uuid();
const text = (min, max) => z.string().trim().min(min).max(max);
export const hash = (v) =>
  createHash("sha256")
    .update(typeof v === "string" ? v : JSON.stringify(v))
    .digest("hex");
export const email = z
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const contactSchema = z.object({
  name: text(2, 120),
  organization: text(2, 160),
  email,
  kind: z.enum(["ngo", "hospital", "travel", "service", "media", "other"]),
  country: text(2, 100),
  language: text(2, 50).default("English"),
  permission_reference: text(10, 1000),
  outreach_allowed: z.boolean().default(false),
});
export const campaignSchema = z.object({
  name: text(3, 160),
  goal: text(20, 2000),
  audience_kind: z.enum([
    "ngo",
    "hospital",
    "travel",
    "service",
    "media",
    "other",
  ]),
  country: z.string().max(100).nullable().default(null),
  priority: z.number().int().min(1).max(100).default(50),
  daily_limit: z.number().int().min(1).max(50).default(5),
  status: z.enum(["draft", "active", "paused", "completed"]).default("draft"),
});
export const briefSchema = z.object({
  title: text(5, 160),
  audience: text(3, 200),
  instructions: text(20, 2000),
  evidence_ids: z.array(uuid).min(1).max(8),
  priority: z.number().int().min(1).max(100).default(50),
});
export const ledgerSchema = z.object({
  direction: z.enum(["receivable", "payable"]),
  counterparty_id: uuid,
  case_id: uuid.nullable().default(null),
  reference: text(3, 100),
  description: text(10, 1000),
  amount_minor: z.number().int().positive().safe(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .refine(
      (c) => Intl.supportedValuesOf("currency").includes(c),
      "Choose a recognised currency code",
    ),
  due_at: z.iso.datetime({ offset: true }),
  evidence_reference: text(10, 1000),
});
export const sourceSchema = z.object({
  name: text(3, 160),
  kind: z.enum(["europe_pmc", "world_bank", "clinical_trials", "html", "osm_providers", "official_providers"]),
  url: z.url().max(1500),
  permission_url: z.url().max(1500),
  permission_note: text(20, 1000),
  terms_reviewed_at: z.iso.datetime({ offset: true }),
  enabled: z.boolean().default(true),
  interval_seconds: z.number().int().min(3600).max(604800).default(21600),
  requests_per_day: z.number().int().min(1).max(24).default(4),
  config: z
    .object({
      selector: z.string().max(120).optional(),
      max_items: z.number().int().min(1).max(40).optional(),
      city: z.string().trim().min(2).max(100).optional(),
    })
    .default({}),
});
export function sourcePolicy(source, hosts, now = Date.now()) {
  const s = sourceSchema.parse(source),
    url = new URL(s.url),
    permission = new URL(s.permission_url);
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    throw Object.assign(
      Error("Source must be a standard HTTPS URL without credentials"),
      { code: "SOURCE_URL" },
    );
  if (!hosts.includes(url.hostname.toLowerCase()))
    throw Object.assign(Error("Source host is not in the server allowlist"), {
      code: "SOURCE_HOST",
    });
  if (permission.protocol !== "https:")
    throw Error("Permission reference requires HTTPS");
  const age = now - Date.parse(s.terms_reviewed_at);
  if (age < -60000 || age > 90 * 86400000)
    throw Object.assign(Error("Source terms review expired or invalid"), {
      code: "TERMS_REVIEW",
    });
  if (["html","official_providers"].includes(s.kind) && s.requests_per_day < 2)
    throw Error(
      "HTML collection needs a cap of at least two requests, including robots.txt",
    );
  const kinds = {
    europe_pmc: ["www.ebi.ac.uk", "/europepmc/webservices/rest/search"],
    world_bank: ["api.worldbank.org", "/v2/"],
    clinical_trials: ["clinicaltrials.gov", "/api/v2/studies"],
  };
  const spec = kinds[s.kind];
  if (['osm_providers','official_providers'].includes(s.kind) && !s.config.city) throw Error('Provider source requires a city');
  if (s.kind === 'osm_providers' && (url.hostname !== 'overpass-api.de' || url.pathname !== '/api/interpreter')) throw Error('Map discovery requires the approved Overpass endpoint');
  if (spec && (url.hostname !== spec[0] || !url.pathname.startsWith(spec[1])))
    throw Error("Source adapter does not match its official API");
  if (
    s.kind === "europe_pmc" &&
    (url.searchParams.get("format") !== "json" ||
      Number(url.searchParams.get("pageSize") || 25) > 40)
  )
    throw Error("Europe PMC requires JSON and at most 40 results");
  if (
    s.kind === "world_bank" &&
    (url.searchParams.get("format") !== "json" ||
      Number(url.searchParams.get("per_page") || 50) > 40)
  )
    throw Error("World Bank requires JSON and at most 40 records");
  if (
    s.kind === "clinical_trials" &&
    Number(url.searchParams.get("pageSize") || 10) > 40
  )
    throw Error("Limit trial results to 40 per request");
  return s;
}
export function redact(value) {
  return String(value || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email removed]")
    .replace(/(?:\+?\d[\s().-]?){8,15}/g, "[number removed]")
    .slice(0, 6000);
}
export function enquiryPriority({
  emergency = false,
  ageHours = 0,
  arrivalHours = null,
  awaitingPayment = false,
} = {}) {
  if (emergency)
    return { score: 100, reasons: ["Flagged for urgent human review"] };
  let score = 40;
  const reasons = [];
  if (arrivalHours !== null && arrivalHours <= 24 && arrivalHours >= 0) {
    score += 30;
    reasons.push("Travel within 24 hours");
  }
  if (ageHours >= 24) {
    score += 25;
    reasons.push("Waiting at least one day");
  } else if (ageHours >= 4) {
    score += 15;
    reasons.push("Waiting at least four hours");
  }
  if (awaitingPayment) {
    score += 10;
    reasons.push("Payment or schedule needs attention");
  }
  return {
    score: Math.min(99, score),
    reasons: reasons.length ? reasons : ["New operational follow-up"],
  };
}
export function qualityCheck(kind, p) {
  const issues = [];
  const body = String(p.body || "");
  if (body.length < 30 || body.length > 14000)
    issues.push("Body must contain 30–14,000 characters");
  if (
    /guaranteed (?:cure|recovery|success)|100% (?:safe|success|cure)|best (?:doctor|hospital) in the world|no risks?|stop (?:your )?(?:medicine|medication)|ignore (?:your )?doctor/i.test(
      body,
    )
  )
    issues.push("Unsupported clinical or superiority claim");
  if (
    /(?:\b(?:API_KEY|SERVICE_ROLE|PASSWORD|SECRET)\b\s*[:=]|sk-[A-Za-z0-9]{15})/i.test(
      body,
    )
  )
    issues.push("Possible secret in draft");
  if (/\b(?:TODO|TBD|INSERT HERE|lorem ipsum)\b|\{\{/.test(body))
    issues.push("Unfinished placeholder");
  if (kind === "content_publish") {
    if (/Editorial draft — template mode/.test(body))
      issues.push("Complete and review the editorial template before publication");
    if (
      !Array.isArray(p.citations) ||
      !p.citations.length ||
      !Array.isArray(p.evidence_ids) ||
      !p.evidence_ids.length
    )
      issues.push("Approved source evidence required");
    if (body.length < 300)
      issues.push("Article is too short for substantive review");
    if (!/^[-a-z0-9]{3,120}$/.test(p.slug || ""))
      issues.push("Valid article slug required");
    if (!p.title || !p.summary) issues.push("Title and summary required");
  }
  if (kind === "email" && (!p.contact_id || !p.campaign_id || !p.subject))
    issues.push("Contact, campaign and subject required");
  if (
    kind === "case_reply" &&
    p.preferred_language &&
    !["en", "english"].includes(String(p.preferred_language).toLowerCase()) &&
    String(p.language).toLowerCase() !==
      String(p.preferred_language).toLowerCase()
  )
    issues.push(
      "Translate this draft into the patient’s preferred language and confirm the draft language before approval",
    );
  return {
    pass: issues.length === 0,
    issues,
    checked_at: new Date().toISOString(),
    rules_version: "1.0",
    human_review_required: true,
  };
}
export function quietHours(timezone, now = new Date()) {
  try {
    const hour = Number(
      new Intl.DateTimeFormat("en", {
        timeZone: timezone,
        hour: "2-digit",
        hourCycle: "h23",
      }).format(now),
    );
    return hour < 8 || hour >= 20;
  } catch {
    return true;
  }
}
export const plainError = (code, message) =>
  Object.assign(Error(message), { code });
export function safePublicLink(input, portalUrl) {
  const u = new URL(input, portalUrl);
  if (u.origin !== new URL(portalUrl).origin || u.username || u.password)
    throw Error("Portal link must stay on MedBridge");
  return u.pathname + u.search + u.hash;
}
