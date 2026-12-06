import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { validWebhook } from "../src/lib/request-security";
import { validReportBytes } from "../src/lib/report-safety";
import { localizeMail } from "../src/lib/localized-mail";
import { languages } from "../src/lib/languages";
import {
  mayJoinConsultation,
  mayManageConsultation,
  mayReadClinicalDetails,
} from "../src/lib/consultation-client-policy";
import { loginDestination } from "../src/lib/auth-navigation";
test("WhatsApp accepts only a valid exact signed payload", () => {
  const secret = "synthetic-webhook-secret",
    raw = '{"object":"whatsapp_business_account"}',
    signature =
      "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  assert.equal(validWebhook(raw, signature, secret), true);
  assert.equal(validWebhook(raw + " ", signature, secret), false);
  assert.equal(validWebhook(raw, null, secret), false);
  assert.equal(validWebhook(raw, signature, undefined), false);
  assert.equal(validWebhook(raw, "sha256=bad", secret), false);
});
test("Report signatures must match their extensions", () => {
  assert(validReportBytes("safe.txt", Buffer.from("A synthetic report")));
  assert(!validReportBytes("fake.pdf", Buffer.from("MZ executable")));
  assert(
    !validReportBytes("safe.txt", Buffer.from("<script>alert(1)</script>")),
  );
  assert(!validReportBytes("safe.txt", Buffer.from([1, 0, 2])));
  assert(validReportBytes("safe.pdf", Buffer.from("%PDF-1.7\nsynthetic")));
  assert(!validReportBytes("safe.html", Buffer.from("some text")));
});
test("Every supported non-English language has translated email logistics", () => {
  const content = {
    subject: "Consultation",
    text: "English detail",
    html: "<p>English detail</p>",
  };
  for (const l of languages) {
    const result = localizeMail(
      content,
      l.code,
      "confirmed",
      "https://example.test/consultations/1",
    );
    if (l.code === "en") {
      assert.deepEqual(result, content);
      continue;
    }
    assert.notEqual(result.subject, content.subject, l.code);
    assert(result.text.includes("English detail"));
    assert(result.html.includes("https://example.test/consultations/1"));
  }
  assert(
    localizeMail(
      content,
      "ar",
      "reminder_1h",
      "https://example.test",
    ).html.includes('dir="rtl"'),
  );
});
test("Scheduling permission does not grant entry into a clinical call", () => {
  const c = {
    hospital_id: "hospital",
    patient_id: "patient",
    doctor_id: "doctor",
  };
  const scheduler = {
    id: "scheduler",
    role: "coordinator",
    staff_capabilities: [
      { hospital_id: "hospital", capability: "scheduling", is_active: true },
    ],
  };
  assert(mayManageConsultation(scheduler, c));
  assert(!mayJoinConsultation(scheduler, c));
  assert(
    !mayReadClinicalDetails(
      { ...scheduler, role: "doctor", affiliated_doctor_id: "other" },
      c,
    ),
  );
  assert(
    !mayJoinConsultation(
      { role: "provider_owner", affiliated_hospital_id: null },
      { hospital_id: null },
    ),
  );
  assert(
    !mayManageConsultation(
      {
        ...scheduler,
        staff_capabilities: [
          { hospital_id: "other", capability: "scheduling", is_active: true },
        ],
      },
      c,
    ),
  );
  assert(mayJoinConsultation({ id: "patient", role: "patient" }, c));
});
test("Recovery resumes only a safe application path", () => {
  assert.equal(
    loginDestination("patient", "/reset-password"),
    "/reset-password",
  );
  assert.equal(
    loginDestination("patient", "/workspace/care"),
    "/workspace/care",
  );
  assert.equal(
    loginDestination("patient", "//attacker.test"),
    "/patient/cases",
  );
  assert.equal(loginDestination("patient", "/admin"), "/patient/cases");
});
