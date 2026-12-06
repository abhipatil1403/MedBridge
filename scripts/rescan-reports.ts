import "dotenv/config";
import { supabaseAdmin as db } from "../src/lib/supabase/admin";
import { scanReport } from "../src/lib/report-safety";
const execute = process.argv.includes("--execute"),
  limit = Math.min(
    500,
    Math.max(
      1,
      Number(
        process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1],
      ) || 50,
    ),
  );
async function main() {
  if (
    execute &&
    (!process.env.REPORT_SCANNER_URL || !process.env.REPORT_SCANNER_TOKEN)
  )
    throw Error("Configure the authenticated scanner before rescan execution.");
  let scanned = 0,
    blocked = 0;
  for (const table of ["case_documents", "patient_vault_documents"]) {
    const r = await db
      .from(table)
      .select("id,file_name,storage_path,storage_bucket")
      .order("created_at")
      .limit(limit);
    if (r.error) throw Error("Report index unavailable.");
    for (const d of r.data) {
      const bucket = d.storage_bucket || "case-vault";
      const previous = await db
        .from("report_scan_results")
        .select("status")
        .eq("storage_bucket", bucket)
        .eq("storage_path", d.storage_path)
        .maybeSingle();
      if (previous.data?.status === "clean") continue;
      if (!execute) {
        scanned++;
        continue;
      }
      try {
        await scanReport(bucket, d.storage_path, d.file_name);
        scanned++;
      } catch {
        blocked++;
      }
    }
  }
  console.log(
    JSON.stringify({
      mode: execute ? "rescan" : "dry_run",
      candidatesOrScanned: scanned,
      blockedOrUnavailable: blocked,
      limitPerIndex: limit,
      note: "No report contents, paths or patient identifiers are logged. Chat-only uploads need separate supervised enumeration.",
    }),
  );
}
void main().catch(() => {
  console.error(
    "Report rescan could not finish. Check scanner configuration and database access.",
  );
  process.exitCode = 1;
});
