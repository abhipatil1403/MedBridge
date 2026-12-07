import { test } from "node:test";
import assert from "node:assert/strict";
import { agentContextTarget } from "../src/lib/agent-context";
import { loginDestination } from "../src/lib/auth-navigation";
const id = "123e4567-e89b-42d3-a456-426614174000";
test("agent findings resume sign-in and route to the actual admin workspace", () => {
  const requested = "/agent-context?type=case&id=" + id;
  assert.equal(loginDestination("admin", requested), requested);
  assert.equal(agentContextTarget("case", id)?.href, "/admin/operations/" + id);
  assert.equal(
    agentContextTarget("consultation", id)?.href,
    "/consultations/" + id,
  );
  assert.equal(agentContextTarget("business", id)?.href, "/admin/partners");
  for (const [type, value] of [
    ["case", "../../admin"],
    ["case", "missing"],
    ["__proto__", id],
    ["https://evil.invalid", id],
  ])
    assert.equal(agentContextTarget(type, value), null);
});
