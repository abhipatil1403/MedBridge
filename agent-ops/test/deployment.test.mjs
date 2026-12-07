import { test } from "node:test";
import assert from "node:assert/strict";
import { productionEnvironment } from "../scripts/configure-production.mjs";
const source =
  "SUPABASE_URL=https://example.supabase.co\nSUPABASE_ANON_KEY=synthetic-anon\nSUPABASE_SERVICE_ROLE_KEY=synthetic-service\nAGENTOPS_EMAIL_ENABLED=true\nAGENTOPS_SESSION_SECRET=local-session\nGROQ_API_KEY=synthetic-model\n";
test("production configuration uses HTTPS, a new session secret and an immutable image, with sending disabled", () => {
  const env = productionEnvironment(
    source,
    "agents.example.com",
    "a".repeat(40),
  );
  assert.equal(env.AGENTOPS_APP_URL, "https://agents.example.com");
  assert.equal(env.AGENTOPS_EMAIL_ENABLED, "false");
  assert.equal(env.AGENTOPS_SESSION_SECRET.length, 64);
  assert.notEqual(env.AGENTOPS_SESSION_SECRET, "local-session");
  assert.equal(env.GROQ_API_KEY, "synthetic-model");
  for (const domain of [
    "localhost",
    "http://agents.example.com",
    "a.local",
    "agents.example.com/path",
    "agents.example.com\nPORT=80",
  ])
    assert.throws(() => productionEnvironment(source, domain, "a".repeat(40)));
  assert.throws(() =>
    productionEnvironment(source, "agents.example.com", "latest"),
  );
  assert.throws(() =>
    productionEnvironment("", "agents.example.com", "a".repeat(40)),
  );
});
