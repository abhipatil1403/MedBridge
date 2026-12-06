import { configuration, database, value } from "../src/config.mjs";
import { hostname } from "node:os";
const db = database(configuration());
try {
  const rows = value(
    await db
      .from("agent_ops_workers")
      .select("id,heartbeat_at,status")
      .like("id", hostname() + ":%")
      .neq("status", "stopped")
      .gte("heartbeat_at", new Date(Date.now() - 120000).toISOString())
      .limit(1),
  );
  process.exit(rows.length ? 0 : 1);
} catch {
  process.exit(1);
}
