import test from "node:test";
import assert from "node:assert/strict";
import { evaluateIntegrations, summarizeIntegrations } from "../src/lib/integration-registry";
import { allowedDestination } from "../src/lib/assistant-navigation";

test("integration registry checks presence safely without exposing secret values", () => {
  const secret = "sk_super_secret_value_should_never_appear";
  const items = evaluateIntegrations({
    GROQ_API_KEY: secret,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: "pub",
    VAPID_PRIVATE_KEY: "priv",
    VAPID_SUBJECT: "mailto:ops@example.org",
    CONSULTATION_CRON_SECRET: "cron",
  });
  const serialized = JSON.stringify(items);
  assert.equal(serialized.includes(secret), false);
  assert.equal(items.find((i) => i.id === "groq_llm")?.status, "configured");
  assert.equal(items.find((i) => i.id === "web_push")?.status, "configured");
  assert.equal(items.find((i) => i.id === "razorpay_payments")?.status, "not_configured");
  assert.equal(items.find((i) => i.id === "airline_gds")?.status, "requires_paid_contract");
  assert.equal(items.find((i) => i.id === "gov_evisa")?.status, "requires_external_access");
  const summary = summarizeIntegrations(items);
  assert.equal(summary.total, items.length);
  assert.equal(summary.configured, 2);
  assert.ok(summary.paidRequired >= 5);
  assert.ok(summary.externalRequired >= 5);
});

test("every free fallback href is an internal path and integrations route is admin-only", () => {
  for (const item of evaluateIntegrations({})) {
    assert.ok(item.freeFallbackHref.startsWith("/"), item.id);
  }
  assert.equal(allowedDestination("admin", "/admin/integrations"), true);
  for (const role of ["patient", "doctor", "provider_owner", "local_partner", "coordinator", "case_manager", "compliance_reviewer", "family_co_decider"]) {
    assert.equal(allowedDestination(role, "/admin/integrations"), false, role);
  }
});
