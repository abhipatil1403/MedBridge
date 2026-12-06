import { createHash } from "node:crypto";
import { supabaseAdmin as db } from "./supabase/admin";
import { MAX_REPORT_BYTES } from "./upload-policy";
export function validReportBytes(name: string, bytes: Buffer) {
  if (!bytes.length || bytes.length > MAX_REPORT_BYTES) return false;
  if (/\.pdf$/i.test(name)) return bytes.subarray(0, 5).toString() === "%PDF-";
  if (/\.png$/i.test(name))
    return bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (/\.jpe?g$/i.test(name))
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (/\.txt$/i.test(name))
    return (
      !bytes.includes(0) &&
      !/<(?:script|iframe|html)[\s>]/i.test(bytes.toString("utf8"))
    );
  return false;
}
export async function scanReport(bucket: string, path: string, name: string) {
  const file = await db.storage.from(bucket).download(path);
  if (file.error || !file.data)
    throw Error("Uploaded report could not be inspected.");
  if (file.data.size > MAX_REPORT_BYTES) throw Error("Report exceeds 20 MB.");
  const bytes = Buffer.from(await file.data.arrayBuffer()),
    hash = createHash("sha256").update(bytes).digest("hex");
  let status = "unavailable",
    scanner = "not-configured";
  if (!validReportBytes(name, bytes)) {
    status = "blocked";
    scanner = "file-format-validation";
  } else if (
    process.env.REPORT_SCANNER_URL &&
    process.env.REPORT_SCANNER_TOKEN
  ) {
    const endpoint = new URL(process.env.REPORT_SCANNER_URL);
    if (endpoint.protocol !== "https:" && process.env.NODE_ENV === "production")
      throw Error("The report scanner requires HTTPS.");
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.REPORT_SCANNER_TOKEN,
          "Content-Type": "application/octet-stream",
        },
        body: new Uint8Array(bytes),
        signal: AbortSignal.timeout(40000),
      });
      const b = await r.json();
      if (
        r.ok &&
        b.sha256 === hash &&
        ["clean", "blocked"].includes(b.status)
      ) {
        status = b.status;
        scanner = "clamav";
      }
    } catch {
      scanner = "scanner-unreachable";
    }
  }
  const saved = await db.from("report_scan_results").upsert({
    storage_bucket: bucket,
    storage_path: path,
    sha256: hash,
    status,
    scanner,
    checked_at: new Date().toISOString(),
  });
  if (saved.error) throw Error("Report inspection could not be recorded.");
  if (status === "blocked")
    throw Error(
      "This file was blocked by report safety checks. Choose a safe, correctly formatted report.",
    );
  if (status !== "clean" && process.env.REPORT_SCANNER_REQUIRED === "true")
    throw Error(
      "Report is quarantined while the scanner is unavailable. Please try again later.",
    );
  return { status, sha256: hash };
}
export async function assertReportSafe(bucket: string, path: string) {
  const r = await db
    .from("report_scan_results")
    .select("status")
    .eq("storage_bucket", bucket)
    .eq("storage_path", path)
    .maybeSingle();
  if (
    r.error ||
    r.data?.status === "blocked" ||
    (process.env.REPORT_SCANNER_REQUIRED === "true" &&
      r.data?.status !== "clean")
  )
    throw Error("This report is quarantined pending a successful safety scan.");
}
