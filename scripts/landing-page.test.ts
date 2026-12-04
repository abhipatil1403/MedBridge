import assert from "node:assert/strict";
import { test } from "node:test";
import {
  destinations,
  procedureCategories,
  procedureHighlights,
  recoveryStories,
} from "../src/data/landing-page";
test("procedure estimates come from matching non-consultation catalogue rows", () => {
  const result = procedureHighlights([
    {
      treatment_name: "Knee Replacement (Unilateral)",
      specialty_name: "Orthopedics",
      min_cost_usd: 5200,
    },
    {
      treatment_name: "Video Consultation",
      specialty_name: "Orthopedics",
      min_cost_usd: 20,
    },
    {
      treatment_name: "Cardiac bypass (CABG)",
      specialty_name: "Cardiology",
      min_cost_usd: 7100,
    },
    { treatment_name: "Knee Replacement (Bilateral)", min_cost_usd: 9000 },
    { treatment_name: "Knee Replacement - unknown", min_cost_usd: null },
  ]);
  const knee = result.find((p) => p.slug === "knee-replacement")!;
  assert.equal(knee.fromUsd, 5200);
  assert.equal(knee.href, "/treatments/knee-replacement");
  assert.equal(result.find((p) => p.slug === "ivf")?.fromUsd, null);
  assert.equal(result.find((p) => p.slug === "cardiac-bypass")?.fromUsd, 7100);
  assert.ok(
    result.every(
      (p) =>
        p.href.startsWith("/treatments/") ||
        p.href.startsWith("/hospitals?search="),
    ),
  );
});
test("artwork slugs are unique safe names and seeded journeys identify themselves as illustrative", () => {
  for (const list of [destinations, procedureCategories]) {
    assert.equal(new Set(list.map((p) => p.slug)).size, list.length);
    assert.ok(list.every((p) => /^[a-z-]+$/.test(p.slug)));
  }
  assert.ok(recoveryStories.length >= 3);
  assert.ok(recoveryStories.every((s) => /illustrative/.test(s.person)));
  assert.ok(recoveryStories.every((s) => s.milestones.length >= 3));
});
