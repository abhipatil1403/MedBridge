import test from "node:test";
import assert from "node:assert/strict";
import {
  REHAB_TEMPLATES,
  formatRehabThreshold,
  parseRehabThreshold,
  evaluateRehabAlert,
} from "../src/lib/rehab-library";
import {
  DEFAULT_BUDGET_CATEGORIES,
  calculateScenarioBudget,
  buildInstalmentSchedule,
  calculatePartialRefund,
} from "../src/lib/financial-planning";
import { computePartnerScorecard } from "../src/lib/partner-scorecard";

test("rehab templates and threshold formatting/parsing work end to end", () => {
  assert.ok(REHAB_TEMPLATES.length >= 5);
  const tag = formatRehabThreshold({ painMax: 8, mobilityMin: 2 });
  assert.equal(tag, "[Threshold: pain>=8 mobility<=2]");
  assert.deepEqual(parseRehabThreshold(`Exercises\n${tag}`), { painMax: 8, mobilityMin: 2 });
  assert.deepEqual(parseRehabThreshold("No tag"), { painMax: null, mobilityMin: null });
});

test("rehab escalation alert triggers on high pain or low mobility only", () => {
  const note = "Gentle walking\n[Threshold: pain>=8 mobility<=2]";
  assert.equal(evaluateRehabAlert("5/6", note).triggered, false);
  const highPain = evaluateRehabAlert("8/5", note);
  assert.equal(highPain.triggered, true);
  assert.match(highPain.reasons[0], /pain 8\/10/);
  const lowMob = evaluateRehabAlert("3/2", note);
  assert.equal(lowMob.triggered, true);
  assert.match(lowMob.reasons[0], /mobility 2\/10/);
  assert.equal(evaluateRehabAlert("bad", note).triggered, false);
});

test("scenario budgeting calculates min, expected, max and contingency accurately", () => {
  const items = DEFAULT_BUDGET_CATEGORIES.map((item, idx) =>
    idx === 0 ? { ...item, min: 3000, expected: 3500, max: 4200 } :
    idx === 1 ? { ...item, min: 200, expected: 300, max: 500 } : item,
  );
  const result = calculateScenarioBudget(items, 10);
  assert.equal(result.min, 3200);
  assert.equal(result.expected, 3800);
  assert.equal(result.max, 4700);
  assert.equal(result.contingencyAmount, 380);
  assert.equal(result.expectedWithContingency, 4180);
});

test("instalment schedule preserves exact total including odd-penny splits", () => {
  const rows = buildInstalmentSchedule(1000, 20, 3, "2027-01-01");
  assert.equal(rows.length, 4);
  assert.equal(rows[0].amount, 200);
  assert.equal(rows[0].dueDate, "2027-01-01");
  const sum = Math.round(rows.reduce((s, r) => s + r.amount * 100, 0)) / 100;
  assert.equal(sum, 1000);
  assert.equal(buildInstalmentSchedule(0, 20, 2).length, 0);
});

test("partial refund calculator caps deductions at paid amount", () => {
  const r = calculatePartialRefund(1000, 15, 50);
  assert.equal(r.totalDeduction, 200);
  assert.equal(r.refundable, 800);
  const capped = calculatePartialRefund(100, 90, 50);
  assert.equal(capped.totalDeduction, 100);
  assert.equal(capped.refundable, 0);
});

test("partner scorecard computes completion and cancellation rates cleanly", () => {
  const empty = computePartnerScorecard({ orders: [], listings: [], enquiryCount: 0 });
  assert.equal(empty.completionRate, null);
  assert.equal(empty.cancellationRate, null);
  const s = computePartnerScorecard({
    orders: [
      { status: "completed" },
      { status: "completed" },
      { status: "completed" },
      { status: "cancelled" },
      { status: "open" },
    ],
    listings: [
      { status: "approved", is_active: true },
      { status: "approved", is_active: false },
      { status: "pending", is_active: true },
    ],
    enquiryCount: 7,
  });
  assert.equal(s.completed, 3);
  assert.equal(s.cancelled, 1);
  assert.equal(s.active, 1);
  assert.equal(s.completionRate, 75);
  assert.equal(s.cancellationRate, 25);
  assert.equal(s.activeListings, 1);
  assert.equal(s.pendingListings, 1);
  assert.equal(s.enquiryCount, 7);
});
