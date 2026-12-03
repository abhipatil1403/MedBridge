import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase configuration missing");
const response = await fetch(`${url}/rest/v1/`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) throw new Error(`Schema read failed: ${response.status}`);
const schema = await response.json();
for (const name of [
  "user_profiles",
  "cases",
  "case_documents",
  "case_messages",
  "quote_requests",
  "quotes",
  "teleconsultations",
  "visa_letters",
  "logistics_tasks",
  "compliance_reviews",
  "compliance_queue",
  "audit_logs",
  "hospitals",
  "doctors",
]) {
  const def = schema.definitions?.[name];
  console.log(
    name,
    def
      ? JSON.stringify(
          Object.fromEntries(
            Object.entries(def.properties).map(([k, v]) => [
              k,
              v.enum || v.type,
            ]),
          ),
        )
      : "MISSING",
  );
}
console.log(
  "RPCs:",
  Object.keys(schema.paths || {}).filter((p) => p.startsWith("/rpc/")),
);

console.log(
  "Column type details:",
  JSON.stringify({
    tier: schema.definitions.cases.properties.tier,
    compliance: schema.definitions.doctors.properties.compliance,
    verification: schema.definitions.doctors.properties.verification,
  }),
);

if (process.argv.includes("--fixture")) {
  const fs = await import("node:fs/promises");
  await fs.mkdir(".tmp", { recursive: true });
  await fs.writeFile(
    ".tmp/runtime-schema.json",
    JSON.stringify(schema.definitions, null, 2),
  );
  const defs = schema.definitions;
  let sql =
    "create role anon; create role authenticated; create role service_role; create publication supabase_realtime;\n";
  const enums = new Map();
  for (const d of Object.values(defs))
    for (const v of Object.values(d.properties || {}))
      if (v.enum) enums.set(v.format, v.enum);
  for (const [name, values] of enums)
    sql +=
      "create type " +
      name +
      " as enum (" +
      values.map((v) => "'" + v.replaceAll("'", "''") + "'").join(",") +
      ");\n";
  for (const [name, d] of Object.entries(defs)) {
    const cols = [];
    for (const [col, v] of Object.entries(d.properties || {})) {
      let type = v.enum
        ? v.format
        : v.format === "uuid"
          ? "uuid"
          : v.type === "array"
            ? "text[]"
            : v.type === "integer"
              ? "integer"
              : v.type === "number"
                ? "numeric"
                : v.type === "boolean"
                  ? "boolean"
                  : v.type === "object"
                    ? "jsonb"
                    : v.format?.includes("timestamp")
                      ? "timestamptz"
                      : v.format === "date"
                        ? "date"
                        : "text";
      if (["shortlisted_hospital_ids", "shortlisted_doctor_ids"].includes(col))
        type = "uuid[]";
      let def =
        col === "id" && type === "uuid"
          ? " default gen_random_uuid()"
          : col === "created_at" || col === "updated_at"
            ? " default now()"
            : col === "stage"
              ? " default '1_new_inquiry'"
              : col === "status"
                ? " default 'pending'"
                : col === "accreditations"
                  ? " default '{}'"
                  : "";
      cols.push(
        '"' + col + '" ' + type + def + (col === "id" ? " primary key" : ""),
      );
    }
    sql += 'create table public."' + name + '" (' + cols.join(",") + ");\n";
  }
  await fs.writeFile(".tmp/schema-fixture.sql", sql);
  console.log("Wrote local schema-only fixture (no patient records).");
}
