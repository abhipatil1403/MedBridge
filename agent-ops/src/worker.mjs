import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import {
  configuration,
  database,
  value,
  iso,
  log,
  errorCode,
} from "./config.mjs";
import { handlers } from "./agents.mjs";
import { runJob } from "./engine.mjs";
import { executeAction } from "./actions.mjs";
import { reviewHealth } from "./review-adapter.mjs";
const config = configuration(),
  db = database(config),
  id = hostname() + ":" + randomUUID(),
  once = process.argv.includes("--once");
let stopping = false;
process.on("SIGTERM", () => {
  stopping = true;
});
process.on("SIGINT", () => {
  stopping = true;
});
async function pulse(status = "ready") {
  value(
    await db
      .from("agent_ops_workers")
      .upsert({ id, version: "1.0.0", status, heartbeat_at: iso() }),
  );
}
async function tick() {
  await pulse();
  const renewal = await reviewHealth(db);
  if (!renewal.available) throw Object.assign(Error(renewal.message), { code: "REVIEW_MIGRATION_REQUIRED" });
  const settings = value(
    await db.from("agent_ops_settings").select("*").single(),
  );
  if (settings.paused) return;
  await db.rpc("mb_agent_schedule").then(value);
  // At most two jobs per cycle. Claim in SQL with SKIP LOCKED so replicas remain safe.
  const first = value(await db.rpc("mb_agent_claim", { p_worker: id })),
    second = value(await db.rpc("mb_agent_claim", { p_worker: id }));
  await Promise.all(
    [first, second]
      .filter(Boolean)
      .map((job) => runJob(db, config, job, settings, handlers)),
  );
  const actions = value(
    await db
      .from("agent_ops_actions")
      .select("*")
      .eq("status", "approved")
      .order("priority", { ascending: false })
      .order("created_at")
      .limit(10),
  );
  for (const action of actions) {
    if (stopping) break;
    await executeAction(db, config, action);
  }
  await pulse();
}
log("worker_started", { worker: id, once });
let heartbeat = setInterval(
  () =>
    void pulse(stopping ? "stopping" : "working").catch((e) =>
      log("heartbeat_failed", { code: errorCode(e) }),
    ),
  30000,
);
try {
  do {
    try {
      await tick();
    } catch (e) {
      log("worker_tick_failed", { code: errorCode(e) });
      if (once) process.exitCode = 1;
    }
    if (once || stopping) break;
    await new Promise((r) => {
      const timer = setTimeout(r, config.pollSeconds * 1000);
      timer.unref();
    });
  } while (!stopping);
} finally {
  clearInterval(heartbeat);
  await pulse("stopped").catch(() => {});
  log("worker_stopped", { worker: id });
}
