import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  computeJourneyProgress,
  checkDocumentChecklist,
  buildUnifiedTimeline,
  summarizeObligations,
} from "../src/lib/journey-intelligence";
import { compareOffers, evidenceCompleteness } from "../src/lib/journey-planning";
import {
  CONDITION_DIRECTORY,
  getConditionBySlug,
  searchConditions,
  matchConditionFromText,
} from "../src/lib/condition-directory";
import {
  computeDataIntelligence,
  detectDuplicateHospitals,
  isStaleTimestamp,
} from "../src/lib/data-intelligence";
import { allowedDestination, navigationRequest } from "../src/lib/assistant-navigation";
import { languages } from "../src/lib/languages";

test("journey progress prioritizes overdue items, then missing docs, then quote steps", () => {
  const overdue = computeJourneyProgress({
    caseId: "c1", documentCount: 0, verifiedQuoteCount: 0, acceptedQuoteCount: 0,
    latestHospitalEvent: null, visaStatus: null, completedVisits: 0, openObligations: 1, overdueCount: 2,
  });
  assert.equal(overdue.nextAction.href, "/workspace/inbox");

  const noDocs = computeJourneyProgress({
    caseId: "c1", documentCount: 0, verifiedQuoteCount: 0, acceptedQuoteCount: 0,
    latestHospitalEvent: null, visaStatus: null, completedVisits: 0, openObligations: 0, overdueCount: 0,
  });
  assert.equal(noDocs.nextAction.title, "Upload medical reports");

  const discharged = computeJourneyProgress({
    caseId: "c1", documentCount: 2, verifiedQuoteCount: 2, acceptedQuoteCount: 1,
    latestHospitalEvent: "discharge", visaStatus: "issued", completedVisits: 1, openObligations: 0, overdueCount: 0,
  });
  assert.equal(discharged.nextAction.title, "Schedule post-discharge follow-up");
  assert.equal(discharged.milestones.find(m=>m.id==="followup")?.done,false);
  assert.ok(discharged.percent >= 80);
});

test("document checklist adapts by specialty and detects filename hints", () => {
  const cardiac = checkDocumentChecklist("Cardiac Surgery", [
    { doc_category: "medical_report", file_name: "coronary_angiography.pdf" },
  ]);
  assert.equal(cardiac.find((i) => i.id === "cardiac_imaging")?.found, true);
  assert.equal(cardiac.find((i) => i.id === "passport")?.found, false);

  const onco = checkDocumentChecklist("Medical Oncology", []);
  assert.equal(onco.some((i) => i.id === "biopsy"), true);
});

test("unified timeline sorts overdue items first across all five sources", () => {
  const list = buildUnifiedTimeline({
    todayIso: "2026-12-20",
    consultations: [{ id: "v1", consult_type: "video", status: "scheduled", starts_at: "2026-12-25T10:00:00Z" }],
    transfers: [{ id: "t1", task_type: "airport_pickup", status: "assigned", scheduled_at: "2026-12-22T08:00:00Z" }],
    bookings: [{ id: "b1", title: "Hotel stay", status: "confirmed", due_at: "2026-12-23T12:00:00Z" }],
    checkins: [{ id: "r1", milestone_days: 7, status: "pending", due_on: "2026-12-18" }],
    requests: [{ id: "q1", kind: "travel change", state: "open", due: "2026-12-19" }],
  });
  assert.equal(list.length, 5);
  assert.equal(list[0].overdue, true);
  assert.equal(list[1].overdue, true);
  assert.equal(list[4].at, "2026-12-25T10:00:00Z");
});

test("obligations summary keeps currencies separate and ignores settled items", () => {
  const result = summarizeObligations([
    { status: "open", data: { currency: "USD", amount: 120.5 } },
    { status: "pending", data: { currency: "USD", amount: 79.5 } },
    { status: "open", data: { currency: "INR", amount: 5000 } },
    { status: "paid", data: { currency: "USD", amount: 999 } },
  ]);
  assert.equal(result.openCount, 3);
  assert.deepEqual(result.totalsByCurrency, { USD: 200, INR: 5000 });
});

test("quote matching scores required inclusions, evidence completeness and staleness", () => {
  const offers = [
    {
      id: "q1",
      hospital_id: "h1",
      hospital: { name: "Alpha", city: "Pune", retrieved_at: "2026-12-01T00:00:00Z" },
      total_amount_usd: 4000,
      estimated_stay_days: 5,
      valid_until: "2027-01-15",
      inclusions: ["Room", "ICU", "Physiotherapy"],
      exclusions: ["Flights"],
    },
    {
      id: "q2",
      hospital_id: "h2",
      hospital: { name: "Beta", city: "Pune", retrieved_at: "2025-01-01T00:00:00Z" },
      total_amount_usd: 3900,
      estimated_stay_days: null,
      valid_until: "2027-01-15",
      inclusions: ["Room"],
      exclusions: ["ICU"],
    },
  ];
  assert.equal(evidenceCompleteness(offers[0], "2026-12-20").percent, 100);
  assert.equal(evidenceCompleteness(offers[1], "2026-12-20").fresh, false);
  const ranked = compareOffers(offers, {
    city: "Pune", budget: 5000, days: 7, strict: false, priority: "cost", requiredTerms: ["intensive care unit"],
  }, "2026-12-20");
  assert.equal(ranked[0].o.id, "q1");
  const strict = compareOffers(offers, {
    city: "Pune", budget: 5000, days: 7, strict: true, priority: "cost", requiredTerms: ["intensive care unit"],
  }, "2026-12-20");
  assert.deepEqual(strict.map((r) => r.o.id), ["q1"]);
});

test("condition directory searches synonyms and resolves slugs safely", () => {
  assert.ok(CONDITION_DIRECTORY.length >= 10);
  assert.equal(getConditionBySlug("stroke-recovery")?.category, "Neurology & Rehab");
  assert.equal(searchConditions("CABG")[0]?.slug, "coronary-artery-disease");
  assert.equal(matchConditionFromText("explore options for stroke recovery")?.slug, "stroke-recovery");
  assert.equal(allowedDestination("patient", "/conditions"), true);
  assert.equal(allowedDestination("patient", "/conditions/stroke-recovery"), true);
  assert.equal(navigationRequest("patient", "Open conditions")?.cards[0].href, "/conditions");
});

test("data intelligence detects duplicate hospitals and missing/stale fields", () => {
  assert.equal(isStaleTimestamp("2025-01-01T00:00:00Z", "2026-12-20"), true);
  assert.equal(isStaleTimestamp("2026-12-01T00:00:00Z", "2026-12-20"), false);
  const dups = detectDuplicateHospitals([
    { id: "1", name: "Sunrise Hospital", city: "Pune" },
    { id: "2", name: "Sunrise Medical Centre", city: "pune" },
    { id: "3", name: "Harbor Clinic", city: "Mumbai" },
  ]);
  assert.equal(dups.length, 1);
  const intel = computeDataIntelligence({
    hospitals: [
      { id: "1", name: "Sunrise Hospital", city: "Pune", accreditations: ["NABH"], source_url: "https://example.org", retrieved_at: "2026-12-01T00:00:00Z" },
      { id: "2", name: "Sunrise Medical Centre", city: "pune", accreditations: [], source_url: null, retrieved_at: null },
    ],
    doctors: [
      { id: "d1", full_name: "Dr A", primary_hospital_id: null, teleconsult_fee_usd: null, source_url: null },
    ],
    candidates: [{ status: "pending" }, { status: "published" }, { status: "duplicate" }],
    todayIso: "2026-12-20",
  });
  assert.equal(intel.citiesCovered, 1);
  assert.equal(intel.hospitalsMissingAccreditation, 1);
  assert.equal(intel.hospitalsStale, 1);
  assert.equal(intel.doctorsMissingAffiliation, 1);
  assert.equal(intel.candidateCounts.pending, 1);
});

test("new condition directory labels exist in all 15 non-English locales", () => {
  for (const { code } of languages.filter((l) => l.code !== "en")) {
    const messages = JSON.parse(readFileSync(`public/locales/${code}.json`, "utf8"));
    for (const key of ["Conditions & pathways", "Explore care by condition"]) {
      assert.ok(messages[key], `${code} missing ${key}`);
    }
  }
});
