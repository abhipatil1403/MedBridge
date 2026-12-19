import { value, iso, errorCode, log } from "./config.mjs";
import { qualityCheck, hash, plainError } from "./policy.mjs";
export class RunContext {
  constructor(db, config, job, settings) {
    Object.assign(this, { db, config, job, settings });
    this.checkpoint = { ...job.checkpoint };
    this.steps = 0;
  }
  async heartbeat() {
    this.checkBudget();
    return this.saveCheckpoint();
  }
  async saveCheckpoint() {
    // The cleanup connection stays usable after work I/O is aborted. The SQL
    // lease guard still rejects a stale owner; this never extends lost authority.
    const okay = value(
      await (this.config.controlDb || this.db).rpc("mb_agent_checkpoint", {
        p_id: this.job.id,
        p_token: this.job.lease_token,
        p_checkpoint: this.checkpoint,
      }),
    );
    if (!okay)
      throw plainError("LEASE_LOST", "This run no longer owns its work");
  }
  checkBudget() {
    if (this.config.deadline && (Date.now() >= this.config.deadline || this.config.signal?.aborted))
      throw plainError("SERVERLESS_YIELD", "This run will continue in its next scheduled slice.");
  }
  async event(step, message, metrics = {}, level = "info") {
    value(
      await this.db
        .from("agent_ops_events")
        .insert({ job_id: this.job.id, step, message, metrics, level }),
    );
  }
  async step(name, fn) {
    if (Object.hasOwn(this.checkpoint, name)) return this.checkpoint[name];
    await this.heartbeat();
    await this.event(name, "Started");
    const start = Date.now();
    const result = await fn();
    this.checkpoint[name] = result ?? {};
    await this.heartbeat();
    await this.event(name, "Completed", { elapsed_ms: Date.now() - start });
    this.steps++;
    return result;
  }
  async finding({
    key,
    title,
    detail,
    priority = 50,
    entityType = "operation",
    entityId = null,
    evidence = {},
  }) {
    this.checkBudget();
    const completed = this.checkpoint.__findings || {};
    if (this.config.freeMode && completed[key]) return;
    await this.heartbeat();
    const fingerprint = this.job.agent_id + ":" + key;
    const existing = value(
      await this.db
        .from("agent_ops_findings")
        .select("id")
        .eq("fingerprint", fingerprint)
        .maybeSingle(),
    );
    if (existing)
      value(
        await this.db
          .from("agent_ops_findings")
          .update({ title, detail, priority, evidence, last_seen_at: iso() })
          .eq("id", existing.id),
      );
    else {
      const r = await this.db
        .from("agent_ops_findings")
        .insert({
          agent_id: this.job.agent_id,
          fingerprint,
          title,
          detail,
          priority,
          entity_type: entityType,
          entity_id: entityId,
          evidence,
        });
      if (r.error && r.error.code !== "23505") value(r);
    }
    value(await this.db.from('agent_ops_run_outputs').upsert({job_id:this.job.id,kind:'finding',ref:fingerprint,title,detail},{onConflict:'job_id,kind,ref'}));
    if (this.config.freeMode) this.checkpoint.__findings = { ...completed, [key]: true };
  }
  async propose({ key, kind, title, payload, priority = 50, quality }) {
    await this.heartbeat();
    const reviewed = quality || qualityCheck(kind, payload);
    const r = await this.db
      .from("agent_ops_actions")
      .upsert(
        {
          agent_id: this.job.agent_id,
          job_id: this.job.id,
          dedupe_key: this.job.agent_id + ":" + key,
          kind,
          title,
          payload,
          priority,
          quality: reviewed,
        },
        { onConflict: "dedupe_key", ignoreDuplicates: true },
      );
    value(r);
    return reviewed;
  }
  async exists(key) {
    this.checkBudget();
    return !!value(
      await this.db
        .from("agent_ops_actions")
        .select("id")
        .eq("dedupe_key", this.job.agent_id + ":" + key)
        .maybeSingle(),
    );
  }
}
export async function rows(query, { limit = 5000 } = {}) {
  const records = [];
  for (let from = 0; from < limit; from += 250) {
    const page = value(await query().range(from, from + 249));
    records.push(...page);
    if (page.length < 250) return records;
  }
  throw plainError(
    "SCAN_LIMIT",
    "Scan reached its configured record limit; split the workload before treating it as complete",
  );
}
export async function runJob(db, config, job, settings, handlers) {
  const ctx = new RunContext(db, config, job, settings);
  let timer;
  try {
    timer = setInterval(() => void ctx.heartbeat().catch(() => {}), 30000);
    await ctx.event("run", "Run claimed", {
      attempt: job.attempts,
      agent: job.agent_id,
    });
    const handler = handlers[job.agent_id];
    if (!handler)
      throw plainError("AGENT_MISSING", "Agent handler is unavailable");
    const summary = await handler(ctx);
    const done = value(
      await db.rpc("mb_agent_checkpoint", {
        p_id: job.id,
        p_token: job.lease_token,
        p_checkpoint: ctx.checkpoint,
        p_done: true,
        p_summary: summary || {},
      }),
    );
    if (!done) throw plainError("LEASE_LOST", "Run completion lease expired");
    await ctx.event("run", "Run completed", summary || {});
    log("job_succeeded", { id: job.id, agent: job.agent_id });
    return true;
  } catch (e) {
    if (config.freeMode && (e.code === "SERVERLESS_YIELD" || config.signal?.aborted)) {
      const control = config.controlDb || db;
      value(await control.rpc("mb_agent_free_yield", { p_id: job.id, p_token: job.lease_token, p_checkpoint: ctx.checkpoint }));
      log("job_yielded", { id: job.id, agent: job.agent_id });
      return false;
    }
    const code = errorCode(e);
    await db.rpc("mb_agent_fail", {
      p_id: job.id,
      p_token: job.lease_token,
      p_code: code,
    });
    await ctx
      .event(
        "run",
        "Run failed; retry policy applied",
        { code, attempt: job.attempts },
        "error",
      )
      .catch(() => {});
    log("job_failed", { id: job.id, agent: job.agent_id, code });
    return false;
  } finally {
    clearInterval(timer);
  }
}
export const utcDay = () => iso().slice(0, 10);
export const signature = (value) => hash(value).slice(0, 20);
