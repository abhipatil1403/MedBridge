import { test } from "node:test";
import assert from "node:assert/strict";
import { routeEnquiry, careReply } from "../src/care-routing.mjs";
import { qualityCheck } from "../src/policy.mjs";
test("multi-topic operational enquiries route to relevant status facts without a model", () => {
  const routes = routeEnquiry(
    "My appointment payment, visa and medical report upload",
  );
  assert.deepEqual(routes, ["payment", "appointment", "travel", "records"]);
  const body = careReply({
    routes,
    consultation: { payment_status: "paid", starts_at: "2026-12-10T08:00:00Z" },
  });
  assert.match(body, /do not need to pay/);
  assert.match(body, /saved timezone/);
  assert.match(body, /optional/);
  assert.doesNotMatch(body, /guaranteed|100%/);
});
test("quotes are never described as money owed and clinical questions route to the care team", () => {
  const body = careReply({
    routes: ["payment"],
    quote: { status: "sent", is_verified: true },
  });
  assert.match(body, /not a confirmed payment balance/);
  assert.deepEqual(
    routeEnquiry("Which treatment is medically suitable for me?"),
    ["care_team"],
  );
});
test("an English draft for a different preferred language is blocked until a reviewer confirms its translation", () => {
  const p = {
    body: "Your care team will review this request and confirm the next step.",
    language: "English",
    preferred_language: "Russian",
  };
  assert.equal(qualityCheck("case_reply", p).pass, false);
  assert.equal(
    qualityCheck("case_reply", { ...p, language: "Russian" }).pass,
    true,
  );
});
