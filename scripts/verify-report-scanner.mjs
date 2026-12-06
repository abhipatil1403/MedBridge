import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import dotenv from "dotenv";
const env = dotenv.parse(await readFile("infra/scanner/.env"));
const base = process.env.VERIFY_SCANNER_URL || "http://localhost:4200";
const health = await fetch(base + "/health", {
  signal: AbortSignal.timeout(45000),
});
assert.equal(health.status, 200);
const unauthorised = await fetch(base + "/scan", {
  method: "POST",
  body: "Synthetic report",
});
assert.equal(unauthorised.status, 401);
async function scan(bytes) {
  const r = await fetch(base + "/scan", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.REPORT_SCANNER_TOKEN,
      "content-type": "application/octet-stream",
    },
    body: bytes,
    signal: AbortSignal.timeout(45000),
  });
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.sha256, createHash("sha256").update(bytes).digest("hex"));
  return b.status;
}
assert.equal(
  await scan(
    Buffer.from("Synthetic clean consultation report. No patient data."),
  ),
  "clean",
);
// Standard harmless antivirus validation string, assembled only in memory.
const test = Buffer.from(
  [
    "X5O!P%@AP[4",
    "\\PZX54(P^)7CC)7}$",
    "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!",
    "$H+H*",
  ].join(""),
);
assert.equal(await scan(test), "blocked");
console.log(
  "PASS real ClamAV clean/antivirus-test detection, content hashes and unauthorised request rejection. No patient reports scanned.",
);
