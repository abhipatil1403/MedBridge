import { test } from "node:test";
import assert from "node:assert/strict";
import { collectSource, DEFAULT_SOURCES } from "../src/sources.mjs";
import { research } from "../src/agents.mjs";
import { runJob } from "../src/engine.mjs";

function fixture() {
  const source = { ...DEFAULT_SOURCES[1], id: "source-1", enabled: true, terms_reviewed_at: new Date().toISOString(), config: {}, failures: 0, lease_token: "source-lease" };
  const evidence = new Map(), calls = [], snapshots = [];
  let claimed = 0;
  const db = {
    async rpc(name, args) {
      calls.push([name, args ? structuredClone(args) : null]);
      if (name === "mb_agent_source_claim") { claimed++; return { data: source }; }
      if (name === "mb_agent_checkpoint" || name === "mb_agent_free_yield") snapshots.push(structuredClone(args.p_checkpoint));
      return { data: true };
    },
    from(table) {
      const filters = {}; let operation = "select", payload;
      const q = {
        select() { return q; }, eq(k, v) { filters[k] = v; return q; }, in() { return q; },
        order() { return q; }, limit() { return q; }, maybeSingle() { return q; },
        insert(p) { operation = "insert"; payload = p; return q; },
        update(p) { operation = "update"; payload = p; return q; },
        upsert(p) { operation = "upsert"; payload = p; return q; },
        then(resolve) {
          let data = null;
          if (table === "agent_ops_sources" && operation === "select") data = [source];
          if (table === "agent_ops_evidence") {
            const key = filters.external_id || payload?.external_id || [...evidence.keys()].find(k => evidence.get(k).id === filters.id);
            if (operation === "select") data = evidence.get(key) || null;
            if (operation === "upsert") evidence.set(key, { id: "evidence:" + key, ...payload });
            if (operation === "update") evidence.set(key, { ...evidence.get(key), ...payload });
          }
          return Promise.resolve({ data }).then(resolve);
        },
      };
      return q;
    },
  };
  const config = { freeMode: true, allowedHosts: ["api.worldbank.org"], controlDb: db };
  const ctx = {
    db, config, checkpoint: {},
    checkBudget() {},
    async saveCheckpoint() { snapshots.push(structuredClone(this.checkpoint)); },
  };
  const body = JSON.stringify([{}, Array.from({ length: 3 }, (_, i) => ({ countryiso3code: "IN", country: { id: "IN", value: "India" }, indicator: { id: "metric", value: "Indicator" }, date: String(2023 + i), value: i }))]);
  return { source, db, config, ctx, body, evidence, snapshots, calls, get claimed() { return claimed; } };
}

test("research resumes at the next stored record without refetching or reclaiming its source", async () => {
  const f = fixture(); let requests = 0;
  const request = async () => { requests++; return { status: 200, headers: {}, body: f.body }; };
  f.ctx.checkBudget = () => {
    if (f.ctx.checkpoint["source-batch:source-1"]?.cursor >= 1)
      throw Object.assign(Error("slice ended"), { code: "SERVERLESS_YIELD" });
  };
  await assert.rejects(() => collectSource(f.ctx, f.source, { request }), { code: "SERVERLESS_YIELD" });
  const saved = f.snapshots.at(-1);
  assert.equal(saved["source-batch:source-1"].cursor, 1);
  assert.equal(saved["source-batch:source-1"].records.length, 3);
  assert.equal(f.evidence.size, 1);
  [...f.evidence.values()][0].review_status = "accepted";
  f.ctx.checkpoint = structuredClone(saved);
  f.ctx.checkBudget = () => {};
  const result = await collectSource(f.ctx, { ...f.source, next_fetch_at: "2099-01-01T00:00:00Z", lease_token: null }, { request });
  assert.equal(result.collected, 3); assert.equal(f.evidence.size, 3);
  assert.equal(requests, 1); assert.equal(f.claimed, 1);
  assert.equal([...f.evidence.values()][0].review_status, "accepted");
  assert.equal(f.ctx.checkpoint["source-batch:source-1"], undefined);
});

test("a buffered source cannot bypass a changed policy or disabled connector", async () => {
  const f = fixture();
  f.ctx.checkBudget = () => { throw Object.assign(Error("yield"), { code: "SERVERLESS_YIELD" }); };
  await assert.rejects(() => collectSource(f.ctx, f.source, { request: async () => ({ status: 200, headers: {}, body: f.body }) }), { code: "SERVERLESS_YIELD" });
  f.ctx.checkBudget = () => {};
  await assert.rejects(() => collectSource(f.ctx, { ...f.source, permission_note: "A newly reviewed and materially different permission statement" }), { code: "SOURCE_CHANGED" });
  assert.equal(f.evidence.size, 0);
  assert.deepEqual(await collectSource(f.ctx, { ...f.source, enabled: false }), { skipped: true, reason: "disabled" });
  assert.equal(f.evidence.size, 0);
});

test("a failed source outcome is saved when its reporting crosses the serverless deadline", async () => {
  const f = fixture(); f.config.allowedHosts = []; // Policy failure: no external request.
  const job = { id: "job", agent_id: "research", lease_token: "job-lease", checkpoint: {}, attempts: 1 };
  await runJob(f.db, f.config, job, {}, {
    research: ctx => {
      ctx.checkBudget = () => {
        if (ctx.checkpoint["source:source-1"]?.failed)
          throw Object.assign(Error("slice ended before reporting"), { code: "SERVERLESS_YIELD" });
      };
      return research(ctx);
    },
  });
  const yielded = f.calls.find(([name]) => name === "mb_agent_free_yield");
  assert.deepEqual(yielded[1].p_checkpoint.__research_sources, ["source-1"]);
  assert.equal(yielded[1].p_checkpoint["source:source-1"].failed, true);
  assert.equal(yielded[1].p_checkpoint["source:source-1"].code, "SOURCE_HOST");
  const resumed = { ...job, checkpoint: yielded[1].p_checkpoint };
  assert.equal(await runJob(f.db, f.config, resumed, {}, { research }), true);
  assert.equal(f.claimed, 1); // Cached failure is reported, not fetched again.
  const complete = f.calls.find(([name, args]) => name === "mb_agent_checkpoint" && args.p_done);
  assert.equal(complete[1].p_summary.source_failures, 1);
});
