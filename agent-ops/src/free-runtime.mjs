import { timingSafeEqual, randomUUID } from "node:crypto";
import { configuration, database, value, errorCode, log } from "./config.mjs";
import { reviewHealth } from "./review-adapter.mjs";
import { handlers } from "./agents.mjs";
import { runJob } from "./engine.mjs";
import { executeAction } from "./actions.mjs";

export function validTickSecret(header, secret) {
  if (!secret || secret.length < 32 || typeof header !== "string") return false;
  const expected = Buffer.from("Bearer " + secret), actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function freeTick(config, { db = database(config), makeDb = database, run = runJob, dispatch = executeAction, clock = Date.now, cpu = process.cpuUsage } = {}) {
  const renewal = await reviewHealth(db);
  if (!renewal.available) throw Object.assign(Error(renewal.message || "Review migration health check failed"), { code: "REVIEW_MIGRATION_REQUIRED" });
  const token = value(await db.rpc("mb_agent_free_begin"));
  if (!token) return { status: "skipped", reason: "paused, already ran this half-hour, busy, or daily quota reached" };
  const start = clock(), initialCpu = cpu();
  const signal = AbortSignal.timeout(30000);
  const bounded = { ...config, signal, deadline: start + 25000, controlDb: db };
  const workDb = makeDb(bounded);
  let outcome = "failed";
  try {
    value(await db.from("agent_ops_workers").upsert({ id: "serverless", version: "free-1", status: "working", heartbeat_at: new Date(clock()).toISOString() }));
    value(await db.rpc("mb_agent_free_prune"));
    value(await db.rpc("mb_agent_free_schedule"));
    const settings = value(await db.from("agent_ops_settings").select("*").single());
    // Dispatch reviewed portal actions before spending this tick on a job. SMTP is off.
    const actions = value(await workDb.from("agent_ops_actions").select("*").eq("status", "approved").neq("kind", "email").order("priority", { ascending: false }).limit(5));
    for (const action of actions) {
      if (clock() >= bounded.deadline) break;
      const result = await dispatch(workDb, bounded, action);
      if (!result?.deferred && !result?.error && !result?.disabled && !result?.skipped) break;
    }
    if (clock() < bounded.deadline) {
      const job = value(await db.rpc("mb_agent_free_claim", { p_worker: "serverless:" + randomUUID() }));
      if (job) {
        const completed = await run(workDb, bounded, job, settings, handlers);
        outcome = completed === false ? "job_incomplete" : "processed";
      } else outcome = actions.length ? "dispatched" : "idle";
    } else outcome = "deferred";
    return { status: outcome, mode: "free", next_run: "next scheduled half-hour", drafting: config.draftMode === "template" ? "labelled templates; no model calls" : "explicit Groq Free opt-in; capped requests" };
  } finally {
    const used = cpu(initialCpu);
    // A failure here keeps the full reservation charged; it cannot reopen this slot.
    value(await db.rpc("mb_agent_free_finish", { p_token: token, p_elapsed_ms: Math.ceil(clock() - start), p_cpu_ms: Math.ceil((used.user + used.system) / 1000) }));
    value(await db.from("agent_ops_workers").upsert({ id: "serverless", version: "free-1", status: outcome === "failed" ? "failed" : "scheduled", heartbeat_at: new Date(clock()).toISOString() }));
  }
}

export function createTickHandler({ env = process.env, tick = freeTick } = {}) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    if (req.method !== "POST") { res.statusCode = 405; res.setHeader("Allow", "POST"); return res.end(); }
    if (!validTickSecret(req.headers.authorization, env.AGENTOPS_CRON_SECRET)) { res.statusCode = 401; return res.end(); }
    try {
      const config = configuration({ ...env, AGENTOPS_FREE_MODE: "true" });
      const result = await tick(config);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(result));
    } catch (e) {
      log("free_tick_failed", { code: errorCode(e) });
      res.statusCode = 503;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Scheduled run failed; inspect logs and migration status", code: errorCode(e) }));
    }
  };
}
