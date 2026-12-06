import { configuration, database, value } from "../src/config.mjs";
import { collectSource } from "../src/sources.mjs";
const config = configuration(),
  db = database(config),
  sources = value(
    await db.from("agent_ops_sources").select("*").eq("enabled", true),
  );
let failed = false;
for (const source of sources) {
  try {
    const result = await collectSource({ db, config }, source);
    console.log(JSON.stringify({ source: source.name, ...result }));
  } catch (e) {
    failed = true;
    console.log(
      JSON.stringify({
        source: source.name,
        error: e.code || "SOURCE_FETCH_FAILED",
      }),
    );
  }
}
process.exitCode = failed ? 1 : 0;
