import { configuration, database, value, iso } from "../src/config.mjs";
import { DEFAULT_SOURCES } from "../src/sources.mjs";
import { sourcePolicy } from "../src/policy.mjs";
if (!process.argv.includes("--reviewed"))
  throw Error(
    "Read the permission references in README.md and pass --reviewed explicitly.",
  );
const config = configuration(),
  db = database(config);
let added = 0;
for (const source of DEFAULT_SOURCES) {
  const existing = value(
    await db
      .from("agent_ops_sources")
      .select("id")
      .eq("url", source.url)
      .maybeSingle(),
  );
  if (existing) continue;
  value(
    await db
      .from("agent_ops_sources")
      .insert(
        sourcePolicy(
          { ...source, terms_reviewed_at: iso() },
          config.allowedHosts,
        ),
      ),
  );
  added++;
}
value(
  await db
    .from("agent_ops_audit")
    .insert({
      event: "default_source_permissions_reviewed",
      entity_id: "setup",
      details: { added, adapter_names: DEFAULT_SOURCES.map((s) => s.kind) },
    }),
);
console.log(JSON.stringify({ added, documentedPublicApisOnly: true }));
