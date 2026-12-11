import { test } from "node:test";
import assert from "node:assert/strict";
import { configuration } from "../src/config.mjs";
import { freeTick, createTickHandler, validTickSecret } from "../src/free-runtime.mjs";
import { templateDraft } from "../src/template-drafts.mjs";
import { qualityCheck } from "../src/policy.mjs";
import { runJob } from "../src/engine.mjs";
import { handlers } from "../src/agents.mjs";
import { createHttpHandler } from "../src/http-handler.mjs";
import { draft } from "../src/model.mjs";

const env = { SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "synthetic", SUPABASE_SERVICE_ROLE_KEY: "synthetic", AGENTOPS_APP_URL: "https://agents.vercel.app", AGENTOPS_CRON_SECRET: "x".repeat(64) };
test("Vercel always strips paid integration credentials even if deployment variables enable them", () => {
  const c = configuration({ ...env, VERCEL: "1", GROQ_API_KEY: "paid", SMTP_USER: "paid", RAZORPAY_KEY_SECRET: "paid", AGENTOPS_EMAIL_ENABLED: "true", AGENTOPS_FREE_MODE: "false" });
  assert.equal(c.freeMode, true); assert.equal(c.draftMode, "template"); assert.equal(c.emailEnabled, false);
  assert.equal(c.credentials.GROQ_API_KEY, ""); assert.equal(c.credentials.SMTP_USER, ""); assert.equal(c.credentials.RAZORPAY_KEY_SECRET, "");
});

test("card-free drafts use no model and preserve evidence IDs without pretending to summarize findings", () => {
  const e = templateDraft({ input: { campaign: { goal: "Discuss a care coordination introduction" }, contact: { name: "Example", organization: "Example NGO", language: "en" } } });
  assert.equal(e.usage.total_tokens, 0); assert.equal(e.template, true);
  assert.equal(qualityCheck("email", { ...e.data, contact_id: "c", campaign_id: "g" }).pass, true);
  const article = templateDraft({ input: { brief: { title: "Preparing questions for your care team" }, evidence: [{ id: "e1", title: "A permitted reference", url: "https://example.org/reference" }] } });
  assert.deepEqual(article.data.evidence_ids, ["e1"]);
  assert.match(article.data.body, /template mode/);
  assert.equal(qualityCheck("content_publish", { ...article.data, slug: "care-questions", citations: [{ id: "e1" }] }).pass, false);
  assert.throws(() => templateDraft({ input: { contact: { language: "fr" }, campaign: {} } }), /translation/);
  assert.throws(() => templateDraft({ input: { brief: {}, evidence: [] } }));
});

test("Groq drafting requires explicit opt-in, enforces caps, and never uses a paid fallback", async () => {
  const config = configuration({ ...env, VERCEL: "1", AGENTOPS_FREE_GROQ: "true", GROQ_API_KEY: "synthetic-free-key", SMTP_USER: "must-not-use" });
  assert.equal(config.draftMode, "model"); assert.equal(config.credentials.SMTP_USER, "");
  const calls = [], usage = new Map(); let requests = 0;
  const db = { async rpc(name, args) {
    assert.equal(name, "mb_agent_reserve"); calls.push(args);
    const units = usage.get(args.p_kind) || 0;
    if (units + args.p_units > args.p_limit) return { data: false };
    usage.set(args.p_kind, units + args.p_units); return { data: true };
  } };
  const saved = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    requests++; assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(JSON.parse(options.body).max_tokens, 1200);
    return { ok: true, json: async () => ({ choices: [{ message: { content: '{"subject":"A draft","body":"For review"}' } }], usage: {} }) };
  };
  try {
    const ctx = { db, config, settings: { model_tokens_per_day: 1000000 } };
    const input = { purpose: "Administrative draft", input: { campaign: { goal: "Introduction" } }, schema: "subject, body" };
    assert.equal((await draft(ctx, input)).model, "openai/gpt-oss-120b");
    assert.equal(calls.find(c => c.p_kind === "model_tokens").p_limit, 48000);
    assert.equal(calls.find(c => c.p_kind === "free_model_requests").p_limit, 8);
    await assert.rejects(() => draft(ctx, input), { code: "MODEL_BUDGET" });
    assert.equal(requests, 1);
    await assert.rejects(() => draft(ctx, { ...input, input: { text: "x".repeat(5001) } }), { code: "MODEL_INPUT_LIMIT" });
    assert.equal(requests, 1);
  } finally { globalThis.fetch = saved; }
});

test("cron auth fails closed, accepts only POST and does not reach a database on rejection", async () => {
  assert.equal(validTickSecret("Bearer " + env.AGENTOPS_CRON_SECRET, env.AGENTOPS_CRON_SECRET), true);
  assert.equal(validTickSecret("Bearer wrong", env.AGENTOPS_CRON_SECRET), false);
  let calls = 0;
  const handler = createTickHandler({ env, tick: async c => { calls++; assert.equal(c.freeMode, true); return { status: "processed" }; } });
  const response = () => ({ statusCode: 200, setHeader() {}, end(body) { this.body = body; } });
  let res = response(); await handler({ method: "GET", headers: {} }, res); assert.equal(res.statusCode, 405);
  res = response(); await handler({ method: "POST", headers: {} }, res); assert.equal(res.statusCode, 401); assert.equal(calls, 0);
  res = response(); await handler({ method: "POST", headers: { authorization: "Bearer " + env.AGENTOPS_CRON_SECRET } }, res);
  assert.equal(res.statusCode, 200); assert.equal(calls, 1);
});

function fakeDb({ allow = true, review = true } = {}) {
  const calls = [];
  const db = {
    calls,
    async rpc(name, args) {
      calls.push([name, args]);
      if (name === "mb_agent_review_health") return { data: { version: review ? 1 : 0 } };
      if (name === "mb_agent_free_begin") return { data: allow ? "token" : null };
      if (name === "mb_agent_free_claim") return { data: { id: "job", agent_id: "finance" } };
      return { data: true };
    },
    from(table) {
      calls.push([table]);
      const result = table === "agent_ops_settings" ? { paused: false } : table === "agent_ops_actions" ? [{ id: "action", kind: "portal_notification" }] : null;
      const q = { then(resolve) { return Promise.resolve({ data: result }).then(resolve); } };
      for (const key of ["insert", "upsert", "select", "eq", "neq", "order", "limit", "single"]) q[key] = () => q;
      return q;
    },
  };
  return db;
}
test("a tick dispatches one reviewed action, runs one job, and settles its shared quota", async () => {
  const db = fakeDb(); let dispatched = 0, ran = 0;
  const r = await freeTick(configuration({ ...env, AGENTOPS_FREE_MODE: "true" }), {
    db, makeDb: () => db, dispatch: async () => { dispatched++; }, run: async (_db, c) => { ran++; assert.ok(c.deadline); assert.ok(c.signal); },
  });
  assert.equal(r.status, "processed"); assert.equal(dispatched, 1); assert.equal(ran, 1);
  assert.equal(db.calls.filter(c => c[0] === "mb_agent_free_claim").length, 1);
  assert.equal(db.calls.filter(c => c[0] === "mb_agent_free_finish").length, 1);
});
test("pause/slot/quota rejection skips all work; missing review migration fails closed", async () => {
  const db = fakeDb({ allow: false });
  assert.equal((await freeTick({}, { db })).status, "skipped");
  assert.ok(!db.calls.some(c => c[0] === "mb_agent_free_claim"));
  await assert.rejects(() => freeTick({}, { db: fakeDb({ review: false }) }), { code: "REVIEW_MIGRATION_REQUIRED" });
});
test("failure still settles reservation and publishes a failed heartbeat", async () => {
  const db = fakeDb();
  await assert.rejects(() => freeTick({}, { db, makeDb: () => db, dispatch: async () => { throw Error("synthetic failure"); } }), /synthetic/);
  assert.ok(db.calls.some(c => c[0] === "mb_agent_free_finish"));
});
test("a serverless yield saves progress without consuming a normal failure retry", async () => {
  const db = fakeDb();
  const job = { id: "job", agent_id: "test", checkpoint: { completed: true }, lease_token: "lease" };
  await runJob(db, { freeMode: true, deadline: Date.now() - 1, controlDb: db }, job, {}, { test: ctx => ctx.step("new-step", () => ({})) });
  const yielded = db.calls.find(c => c[0] === "mb_agent_free_yield");
  assert.equal(yielded[1].p_checkpoint.completed, true);
  assert.ok(!db.calls.some(c => c[0] === "mb_agent_fail"));
});

test("all seven agents handle empty live queues in no-API mode; finance ignores inherited gateway credentials", async () => {
  const config = configuration({ ...env, VERCEL: "1", RAZORPAY_KEY_ID: "must-not-use", RAZORPAY_KEY_SECRET: "must-not-use" });
  const saved = globalThis.fetch;
  globalThis.fetch = () => { throw Error("No external request is permitted in this test"); };
  try {
    for (const [name, handler] of Object.entries(handlers)) {
      const db = { from(table) {
        const data = name === "finance" && table === "consultation_payments" ? [{ id: "p", status: "created", order_id: "order", created_at: new Date().toISOString() }] : [];
        const q = new Proxy({}, { get(_target, key) { return key === "then" ? callback => Promise.resolve({ data }).then(callback) : () => q; } });
        return q;
      } };
      const result = await handler({ db, config, job: { checkpoint: {} }, step: (_name, fn) => fn(), finding: async () => {}, propose: async () => {}, event: async () => {}, checkBudget() {} });
      assert.equal(typeof result, "object", name);
      if (name === "finance") assert.equal(result.gateway_configured, false);
    }
  } finally { globalThis.fetch = saved; }
});

test("Vercel pre-parsed login bodies retain origin checks and the 64 KB size bound", async () => {
  const config = { ...configuration(env), sessionSecret: "s".repeat(64) };
  const handler = createHttpHandler(config, { db: { rpc: async () => ({ data: true }) }, makeAuthClient: () => ({ auth: { signInWithPassword: async b => { assert.equal(b.email, "admin@example.org"); return { error: true }; } } }) });
  const req = { method: "POST", url: "/api/login", headers: { origin: config.appUrl, "content-type": "application/json" }, socket: {}, body: { email: "admin@example.org", password: "synthetic" } };
  const response = () => ({ writeHead(status) { this.status = status; }, end() {} });
  let res = response(); await handler(req, res); assert.equal(res.status, 401);
  res = response(); await handler({ ...req, headers: { ...req.headers, origin: "https://attacker.example" } }, res); assert.equal(res.status, 403);
  res = response(); await handler({ ...req, body: { text: "x".repeat(65537) } }, res); assert.equal(res.status, 413);
});
