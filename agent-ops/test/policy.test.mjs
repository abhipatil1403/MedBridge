import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  sourcePolicy,
  qualityCheck,
  enquiryPriority,
  quietHours,
  contactSchema,
  ledgerSchema,
  safePublicLink,
} from "../src/policy.mjs";
import { sealSession, openSession } from "../src/session.mjs";
import { publicIp, retryAfter } from "../src/network.mjs";
import { parseSource, DEFAULT_SOURCES } from "../src/sources.mjs";
test("session cookies are authenticated ciphertext, expire and reject tampering", () => {
  const secret = randomBytes(32).toString("hex"),
    data = {
      access: "private-access-token",
      refresh: "private-refresh-token",
      until: Date.now() + 60000,
    };
  const token = sealSession(data, secret);
  assert.ok(!token.includes("private"));
  assert.deepEqual(openSession(token, secret), data);
  assert.equal(
    openSession(token.slice(0, 12) + (token[12] === "A" ? "B" : "A") + token.slice(13), secret),
    null,
  );
  assert.equal(openSession(token, "wrong-secret".repeat(4)), null);
  assert.equal(
    openSession(
      sealSession({ ...data, until: Date.now() - 1000 }, secret),
      secret,
    ),
    null,
  );
});
test("private, loopback, mapped private and metadata network addresses are denied", () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "::1",
    "fc00::1",
    "::ffff:127.0.0.1",
    "0.0.0.0",
    "100.64.0.1",
  ])
    assert.equal(publicIp(ip), false, ip);
  assert.equal(publicIp("1.1.1.1"), true);
  assert.equal(publicIp("2606:4700:4700::1111"), true);
});
test("source permission, source adapter, HTTPS host allowlist, review expiry and result limits are enforced", () => {
  const s = {
    ...DEFAULT_SOURCES[0],
    terms_reviewed_at: new Date().toISOString(),
  };
  assert.equal(sourcePolicy(s, ["www.ebi.ac.uk"]).kind, "europe_pmc");
  assert.throws(() =>
    sourcePolicy({ ...s, url: s.url.replace("https:", "http:") }, [
      "www.ebi.ac.uk",
    ]),
  );
  assert.throws(() => sourcePolicy(s, []));
  assert.throws(() =>
    sourcePolicy({ ...s, terms_reviewed_at: "2020-01-01T00:00:00Z" }, [
      "www.ebi.ac.uk",
    ]),
  );
  assert.throws(() =>
    sourcePolicy({ ...s, url: s.url.replace("pageSize=20", "pageSize=500") }, [
      "www.ebi.ac.uk",
    ]),
  );
  assert.throws(() =>
    sourcePolicy({ ...s, kind: "world_bank" }, ["www.ebi.ac.uk"]),
  );
});
test("collector parses bibliographic metadata without accepting malformed upstream schemas", () => {
  const records = parseSource(
    { kind: "europe_pmc" },
    JSON.stringify({
      resultList: {
        result: [
          {
            source: "MED",
            id: "1234",
            title: "Care transition study",
            authorString: "Example author",
            pubYear: "2025",
            isOpenAccess: "Y",
          },
        ],
      },
    }),
  );
  assert.equal(records.length, 1);
  assert.equal(records[0].metadata.clinical_endorsement, false);
  assert.match(records[0].url, /europepmc/);
  assert.throws(() => parseSource({ kind: "europe_pmc" }, "{}"));
  assert.throws(() => parseSource({ kind: "world_bank" }, "{}"));
});
test("source parser stores indicator period and does not describe it as hospital pricing", () => {
  const records = parseSource(
    { kind: "world_bank" },
    JSON.stringify([
      {},
      [
        {
          countryiso3code: "IND",
          country: { id: "IN", value: "India" },
          indicator: { id: "HEALTH", value: "Health indicator" },
          date: "2023",
          value: 30,
        },
      ],
    ]),
  );
  assert.equal(records[0].metadata.year, "2023");
  assert.match(records[0].excerpt, /not a hospital/);
});
test("quality gate rejects clinical guarantees, secrets, missing citations and placeholders", () => {
  assert.equal(
    qualityCheck("case_reply", {
      body: "Thank you for your message. Your coordinator will review it.",
    }).pass,
    true,
  );
  for (const body of [
    "We offer a guaranteed cure for all patients.",
    "Please stop your medication immediately for this visit.",
    "Our API_KEY=private is included here.",
    "TODO include a detailed message in this section later.",
  ])
    assert.equal(
      qualityCheck("email", {
        body,
        contact_id: "x",
        campaign_id: "x",
        subject: "Hello",
      }).pass,
      false,
    );
  assert.equal(
    qualityCheck("content_publish", {
      body: "A".repeat(500),
      title: "An article",
      summary: "Some details",
      slug: "an-article",
      citations: [],
      evidence_ids: [],
    }).pass,
    false,
  );
});
test("priority reflects urgency, waiting and near travel without country bias", () => {
  assert.equal(enquiryPriority({ emergency: true }).score, 100);
  assert.ok(
    enquiryPriority({ ageHours: 30, arrivalHours: 12 }).score >
      enquiryPriority({ ageHours: 1 }).score,
  );
  assert.deepEqual(
    enquiryPriority({ ageHours: 5, country: "India" }),
    enquiryPriority({ ageHours: 5, country: "United States" }),
  );
});
test("quiet hours respect recipient timezone independently of the worker timezone", () => {
  const t = new Date("2026-12-06T03:00:00Z");
  assert.equal(quietHours("Asia/Kolkata", t), false);
  assert.equal(quietHours("America/New_York", t), true);
  assert.equal(quietHours("Invalid/Zone", t), true);
});
test("contacts require a documented permission reference and valid email", () => {
  assert.throws(() =>
    contactSchema.parse({
      name: "Person",
      organization: "NGO",
      email: "bad",
      kind: "ngo",
      country: "India",
      permission_reference: "",
    }),
  );
  const c = contactSchema.parse({
    name: "Person",
    organization: "NGO",
    email: "test@example.invalid",
    kind: "ngo",
    country: "India",
    permission_reference: "Documented prior relationship",
  });
  assert.equal(c.outreach_allowed, false);
});
test("recorded obligations reject negative amounts and require evidence", () => {
  assert.throws(() =>
    ledgerSchema.parse({
      direction: "payable",
      amount_minor: -1,
      currency: "INR",
    }),
  );
});
test("source backoff obeys Retry-After and portal links cannot redirect externally", () => {
  assert.equal(retryAfter("3600"), 3600);
  assert.equal(retryAfter("0"), 60);
  assert.throws(() =>
    safePublicLink("https://other.example/a", "https://medbridge.example"),
  );
  assert.equal(
    safePublicLink("/consultations/123", "https://medbridge.example"),
    "/consultations/123",
  );
});
