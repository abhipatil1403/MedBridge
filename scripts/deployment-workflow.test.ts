import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_REPORT_BYTES,
  validateReport,
  reportStorageCategory,
} from "../src/lib/upload-policy";
import { signUploadTicket, readUploadTicket } from "../src/lib/upload-ticket";
import { permittedRealtimeTables } from "../src/lib/realtime-policy";
import { responseJson } from "../src/lib/report-upload";

test("reports above the function body limit remain valid up to 20 MB", () => {
  validateReport({ name: "report.pdf", size: 6 * 1024 * 1024 });
  validateReport({ name: "scan.JPG", size: MAX_REPORT_BYTES });
  assert.throws(
    () => validateReport({ name: "report.pdf", size: MAX_REPORT_BYTES + 1 }),
    /20 MB/,
  );
  assert.throws(() => validateReport({ name: "report.pdf", size: 0 }), /empty/);
  assert.throws(() => validateReport({ name: "report.exe", size: 100 }), /PDF/);
});
test("document labels map to categories accepted by the live database", () => {
  for (const category of [
    "other",
    "imaging_report",
    "pathology_lab",
    "prescription",
  ])
    assert.equal(reportStorageCategory(category), "medical_report");
  assert.equal(reportStorageCategory("discharge_summary"), "discharge_summary");
  assert.equal(reportStorageCategory("visa_document"), "visa_invitation");
});
test("upload receipts cannot be modified, replayed after expiry, or truncated", () => {
  const previous = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-signing-key";
  try {
    const ticket = {
      caseId: "case-1",
      path: "cases/case-1/random-report.pdf",
      name: "report.pdf",
      size: 100,
      category: "other",
      expires: Date.now() + 10000,
    };
    const receipt = signUploadTicket(ticket);
    assert.deepEqual(readUploadTicket(receipt), ticket);
    assert.throws(
      () => readUploadTicket("e30." + receipt.split(".")[1]),
      /Invalid/,
    );
    assert.throws(() => readUploadTicket(receipt + ".extra"), /Invalid/);
    assert.throws(() => readUploadTicket("bad"), /Invalid/);
    assert.throws(
      () =>
        readUploadTicket(
          signUploadTicket({ ...ticket, expires: Date.now() - 1000 }),
        ),
      /expired/,
    );
  } finally {
    if (previous === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previous;
  }
});
test("notification subscriptions succeed for every portal without granting case access", () => {
  for (const role of [
    "patient",
    "coordinator",
    "case_manager",
    "provider_owner",
    "compliance_reviewer",
    "local_partner",
    "admin",
  ]) {
    assert.ok(
      permittedRealtimeTables(["cases", "notifications"], role).includes(
        "notifications",
      ),
    );
  }
  for (const role of ["compliance_reviewer", "local_partner"]) {
    assert.deepEqual(
      permittedRealtimeTables(["cases", "notifications"], role),
      ["notifications"],
    );
  }
  assert.deepEqual(permittedRealtimeTables(["notifications", "cases"]), []);
  assert.deepEqual(
    permittedRealtimeTables(
      ["compliance_queue", "compliance_reviews"],
      "compliance_reviewer",
    ),
    ["compliance_reviews"],
  );
});
test("HTML platform errors and API failures become readable inline messages", async () => {
  await assert.rejects(
    responseJson(
      new Response("<html>Payload too large</html>", { status: 413 }),
    ),
    /20 MB/,
  );
  await assert.rejects(
    responseJson(new Response("Unavailable", { status: 502 })),
    /try again/,
  );
  await assert.rejects(
    responseJson(Response.json({ error: "Please sign in" }, { status: 401 })),
    /Please sign in/,
  );
  assert.deepEqual(
    await responseJson(Response.json({ caseId: "saved-case" })),
    { caseId: "saved-case" },
  );
});
