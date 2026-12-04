import fs from "node:fs";
import crypto from "node:crypto";
import { parse } from "csv-parse/sync";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import media from "../src/data/hospital-media.json";
import { catalogueKey, legacySeedCost } from "../src/lib/catalogue-integrity";
import { providerPhoto } from "../src/lib/catalogue-media";

dotenv.config({ path: ".env.local" });
const apply = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw Error("Missing Supabase environment configuration");
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const base =
  process.env.VERIFY_BASE_URL || "https://medbridge-five-eta.vercel.app";
const equal = (q: any, field: string, value: unknown) => {
  if (value == null) return q.is(field, null);
  if (Array.isArray(value))
    return q.eq(
      field,
      "{" + value.map((v) => JSON.stringify(String(v))).join(",") + "}",
    );
  return q.eq(field, value);
};

async function main() {
  const [h, d, c] = await Promise.all([
    db.from("hospitals").select("*"),
    db.from("doctors").select("*"),
    db.from("cost_estimates").select("*"),
  ]);
  if (h.error || d.error || c.error)
    throw Error(h.error?.message || d.error?.message || c.error?.message);
  const updates: {
    table: string;
    original: any;
    patch: Record<string, unknown>;
  }[] = [];
  for (const row of h.data || []) {
    const photo = media.find(
      (m) =>
        m.slug === row.slug &&
        catalogueKey(m.name, m.city) === catalogueKey(row.name, row.city),
    );
    if (!photo) continue;
    const patch: Record<string, unknown> = {};
    // Custom provider uploads always win over imported media.
    if (row.image_url === photo.legacyImageUrl)
      patch.image_url = photo.imageUrl;
    if (
      /^https:\/\/medigence\.com\/clinics\/all\/all\/india\?page=[12]$/.test(
        row.source_url || "",
      )
    )
      patch.source_url = photo.sourceUrl;
    const generated = `${row.name} is an internationally accredited tertiary care healthcare institution in ${row.city}, India, equipped with modern surgical suites and dedicated international patient assistance departments.`;
    if (row.summary === generated) patch.summary = null;
    if (Object.keys(patch).length)
      updates.push({ table: "hospitals", original: row, patch });
  }
  const doctors: Record<string, string>[] = parse(
    fs.readFileSync("data/doctors.csv", "utf8"),
    { columns: true, skip_empty_lines: true },
  );
  for (const row of d.data || []) {
    const matches = doctors.filter(
      (d) =>
        d.doctor_name.trim().toLowerCase() ===
          row.full_name.trim().toLowerCase() &&
        (!d.city?.trim() ||
          d.city.trim().toLowerCase() === row.city.trim().toLowerCase()) &&
        (d.hospital_affiliation || "").trim().toLowerCase() ===
          (row.hospital_affiliation_name || "").trim().toLowerCase(),
    );
    if (matches.length !== 1) continue;
    const source = matches[0];
    const patch: Record<string, unknown> = {};
    if (
      /^https:\/\/medigence\.com\/doctors\/all\/all\/india\?page=\d+$/.test(
        row.source_url || "",
      )
    )
      patch.source_url = source.profile_url;
    if (
      /^https:\/\/static\.medigence\.com\/uploads\/doctor\/images\//.test(
        row.image_url || "",
      )
    )
      patch.image_url = providerPhoto(row.image_url, "doctor");
    if (Object.keys(patch).length)
      updates.push({ table: "doctors", original: row, patch });
  }
  for (const row of c.data || []) {
    if (legacySeedCost(row) && row.compliance !== "BLOCKED")
      updates.push({
        table: "cost_estimates",
        original: row,
        patch: { compliance: "BLOCKED" },
      });
  }
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      hospitalUpdates: updates.filter((u) => u.table === "hospitals").length,
      doctorMediaUpdates: updates.filter((u) => u.table === "doctors").length,
      quarantinedSeedPrices: updates.filter((u) => u.table === "cost_estimates")
        .length,
    }),
  );
  if (!apply) return;
  // Refuse to publish local paths until their deployed bytes match our manifest.
  for (let i = 0; i < media.length; i += 8) {
    await Promise.all(
      media
        .slice(i, i + 8)
        .filter((m) => m.imageUrl)
        .map(async (m) => {
          const response = await fetch(new URL(m.imageUrl!, base), {
            signal: AbortSignal.timeout(20000),
          });
          if (!response.ok)
            throw Error(`Deploy image first: ${m.slug} (${response.status})`);
          const hash = crypto
            .createHash("sha256")
            .update(Buffer.from(await response.arrayBuffer()))
            .digest("hex");
          if (hash !== m.sha256)
            throw Error(`Deployed image differs: ${m.slug}`);
        }),
    );
  }
  fs.mkdirSync(".tmp", { recursive: true });
  const backup = `.tmp/catalogue-backup-${Date.now()}.json`;
  fs.writeFileSync(backup, JSON.stringify(updates, null, 2));
  let applied = 0;
  for (const update of updates) {
    let query = db
      .from(update.table)
      .update(update.patch)
      .eq("id", update.original.id);
    const fields =
      update.table === "cost_estimates"
        ? [
            "hospital_id",
            "treatment_name",
            "source_url",
            "created_at",
            "retrieved_at",
            "min_cost_usd",
            "max_cost_usd",
            "compliance",
            "inclusions",
            "exclusions",
          ]
        : Object.keys(update.patch);
    for (const field of fields)
      query = equal(query, field, update.original[field]);
    const result = await query.select("id");
    if (result.error)
      throw Error(
        `${update.table}: ${result.error.message}; backup: ${backup}`,
      );
    applied += result.data?.length || 0;
  }
  console.log(
    JSON.stringify({
      applied,
      skippedConcurrentEdits: updates.length - applied,
      backup,
    }),
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
