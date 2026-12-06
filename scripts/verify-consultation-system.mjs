/** Synthetic accounts/rows only. Gateway capture is explicitly simulated at the service RPC; no external payment/email/video claim is made. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local", quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100",
  password = randomUUID() + "Aa1!",
  tag = "CONSULTCHECK" + Date.now(),
  users = [],
  cases = [],
  files = [];
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
async function account(role, suffix, extra = {}) {
  const email = tag.toLowerCase() + "-" + suffix + "@example.invalid";
  const r = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (r.error) throw r.error;
  const id = r.data.user.id;
  users.push(id);
  const p = await db.from("user_profiles").upsert({
    id,
    email,
    role,
    full_name: tag + " " + suffix,
    is_active: true,
    ...extra,
  });
  if (p.error) throw p.error;
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, next: "/consultations" }),
  });
  assert.equal(login.status, 200);
  const body = await login.json();
  assert.equal(body.redirectUrl, "/consultations");
  return {
    id,
    cookie: login.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
}
async function api(path, actor, body, expected = 200) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(actor ? { Cookie: actor.cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(60000),
  });
  const d = await r.json();
  assert.equal(r.status, expected, path + ": " + JSON.stringify(d));
  return d;
}
try {
  const { data: doctor, error } = await db
    .from("doctors")
    .select("id,primary_hospital_id,full_name,teleconsult_fee_usd")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .gt("teleconsult_fee_usd", 0)
    .not("primary_hospital_id", "is", null)
    .limit(1)
    .single();
  if (error) throw error;
  const [patient, other, specialist, provider, foreignProvider] =
    await Promise.all([
      account("patient", "patient"),
      account("patient", "other"),
      account("doctor", "specialist", {
        affiliated_doctor_id: doctor.id,
        affiliated_hospital_id: doctor.primary_hospital_id,
      }),
      account("provider_owner", "hospital", {
        affiliated_hospital_id: doctor.primary_hospital_id,
      }),
      account("provider_owner", "foreign"),
    ]);
  await api(
    "/api/cases/book-consult",
    null,
    {
      doctorId: doctor.id,
      consultType: "video",
      requestId: randomUUID(),
      conditionNotes: "Synthetic question",
    },
    401,
  );
  const request = {
    doctorId: doctor.id,
    consultType: "video",
    requestId: randomUUID(),
    conditionNotes: tag + " synthetic consultation question",
    preferredStart: new Date(Date.now() + 5 * 86400_000).toISOString(),
    timezone: "Asia/Kolkata",
  };
  const first = await api("/api/cases/book-consult", patient, request);
  cases.push(first.caseId);
  assert.equal(
    (await api("/api/cases/book-consult", patient, request)).consultationId,
    first.consultationId,
  );
  await api(
    "/api/consultations?id=" + first.consultationId,
    other,
    undefined,
    404,
  );
  await api(
    "/api/consultations?id=" + first.consultationId,
    foreignProvider,
    undefined,
    404,
  );
  const reportPath = `cases/${first.caseId}/${randomUUID()}-synthetic-consultation-report.txt`;
  const upload = await db.storage
    .from("case-vault")
    .upload(
      reportPath,
      Buffer.from("Synthetic report for consultation verification"),
      { contentType: "text/plain" },
    );
  assert.ifError(upload.error);
  files.push(reportPath);
  const report = await db
    .from("case_documents")
    .insert({
      case_id: first.caseId,
      file_name: "synthetic-consultation-report.txt",
      storage_path: reportPath,
      storage_bucket: "case-vault",
      uploaded_by: patient.id,
      doc_category: "medical_report",
    })
    .select("id")
    .single();
  assert.ifError(report.error);
  const previewPath =
    "/api/consultations/document?id=" +
    first.consultationId +
    "&documentId=" +
    report.data.id;
  await api(previewPath, other, undefined, 404);
  const preview = await fetch(base + previewPath, {
    headers: { Cookie: specialist.cookie },
    redirect: "manual",
  });
  assert.equal(preview.status, 307);
  const originalReport = await fetch(preview.headers.get("location"));
  assert.equal(
    await originalReport.text(),
    "Synthetic report for consultation verification",
  );
  console.log(
    "PASS assigned specialist can preview the genuine private report; unrelated patients cannot",
  );
  for (const actor of [patient, specialist, provider])
    assert.ok(
      (await api("/api/consultations", actor)).appointments.some(
        (c) => c.id === first.consultationId,
      ),
    );
  const providerPage = await fetch(base + "/provider", {
    headers: { Cookie: specialist.cookie },
  });
  assert.equal(providerPage.status, 200);
  assert.match(await providerPage.text(), /Your appointments/);
  const startsAt = new Date(Date.now() + 7 * 86400_000).toISOString();
  await api(
    "/api/consultations",
    patient,
    {
      id: first.consultationId,
      action: "schedule",
      startsAt,
      timezone: "Asia/Kolkata",
    },
    400,
  );
  const scheduled = await api("/api/consultations", specialist, {
    id: first.consultationId,
    action: "schedule",
    startsAt,
    timezone: "Asia/Kolkata",
  });
  assert.equal(scheduled.appointment.workflow_state, "awaiting_payment");
  assert.equal(scheduled.appointment.status, "requested");
  assert.match(scheduled.appointment.meeting_link, /^\/consultations\//);
  await api(
    "/api/consultations/room",
    patient,
    { id: first.consultationId },
    409,
  );
  if (!process.env.RAZORPAY_KEY_ID)
    await api(
      "/api/consultations/payment",
      patient,
      { id: first.consultationId, action: "order" },
      503,
    );
  await api(
    "/api/consultations/payment",
    other,
    { id: first.consultationId, action: "order" },
    404,
  );
  await api(
    "/api/consultations/payment",
    patient,
    {
      id: first.consultationId,
      action: "verify",
      orderId: "order_forged",
      paymentId: "pay_forged",
      signature: "0".repeat(64),
    },
    400,
  );
  console.log(
    "PASS authenticated idempotent booking, assigned doctor and hospital visibility, foreign-account denial and honest unconfigured checkout",
  );
  const duplicate = await api("/api/cases/book-consult", patient, {
    ...request,
    requestId: randomUUID(),
  });
  cases.push(duplicate.caseId);
  await api(
    "/api/consultations",
    provider,
    {
      id: duplicate.consultationId,
      action: "schedule",
      startsAt,
      timezone: "Asia/Kolkata",
    },
    400,
  );
  const before = (
    await db
      .from("consultation_email_queue")
      .select("recipient_id,event")
      .eq("consultation_id", first.consultationId)
  ).data;
  assert.ok(before.some((j) => j.recipient_id === patient.id));
  assert.ok(before.some((j) => j.recipient_id === specialist.id));
  assert.ok(before.some((j) => j.recipient_id === provider.id));
  const order = "order_synthetic_" + randomUUID().replaceAll("-", ""),
    payment = "pay_synthetic_" + randomUUID().replaceAll("-", "");
  const inserted = await db.from("consultation_payments").insert({
    consultation_id: first.consultationId,
    patient_id: patient.id,
    order_id: order,
    amount: 500000,
    currency: "INR",
    fx_rate: 100,
    key_id: "synthetic-not-a-gateway-key",
    schedule_version: scheduled.appointment.schedule_version,
    status: "created",
  });
  assert.ifError(inserted.error);
  const invalid = await db.rpc("mb_consult_capture", {
    p_order: order,
    p_payment: payment,
    p_amount: 1,
    p_currency: "INR",
  });
  assert.ok(invalid.error);
  const captured = await db.rpc("mb_consult_capture", {
    p_order: order,
    p_payment: payment,
    p_amount: 500000,
    p_currency: "INR",
  });
  assert.ifError(captured.error);
  assert.equal(captured.data.status, "captured");
  assert.ifError(
    (
      await db.rpc("mb_consult_capture", {
        p_order: order,
        p_payment: payment,
        p_amount: 500000,
        p_currency: "INR",
      })
    ).error,
  );
  const confirmed = (
    await api("/api/consultations?id=" + first.consultationId, patient)
  ).appointment;
  assert.equal(confirmed.status, "confirmed");
  assert.equal(confirmed.payment_status, "paid");
  const jobs = (
    await db
      .from("consultation_email_queue")
      .select("recipient_id,event")
      .eq("consultation_id", first.consultationId)
      .like("event", "reminder_%")
  ).data;
  for (const id of [patient.id, specialist.id, provider.id])
    assert.deepEqual(
      new Set(jobs.filter((j) => j.recipient_id === id).map((j) => j.event)),
      new Set(["reminder_24h", "reminder_1h", "reminder_10m"]),
    );
  const calendar = await fetch(
    base + "/api/consultations/calendar?id=" + first.consultationId,
    { headers: { Cookie: patient.cookie } },
  );
  const calendarText = await calendar.text();
  assert.equal(calendar.status, 200, calendarText);
  assert.match(calendarText, /BEGIN:VCALENDAR/);
  await api(
    "/api/consultations/room",
    patient,
    { id: first.consultationId },
    409,
  );
  console.log(
    "PASS database-only simulated settlement, exact amount checks, duplicate-event idempotency, paid schedule, participant reminder queue and private calendar",
  );
  const hosted = await db
    .from("teleconsultations")
    .update({ starts_at: new Date(Date.now() + 10 * 60_000).toISOString() })
    .eq("id", first.consultationId);
  assert.ifError(hosted.error);
  if (!process.env.LIVEKIT_URL)
    await api(
      "/api/consultations/room",
      patient,
      { id: first.consultationId },
      503,
    );
  await api(
    "/api/consultations/room",
    other,
    { id: first.consultationId },
    404,
  );
  await api("/api/consultations", patient, {
    id: first.consultationId,
    action: "cancel",
    reason: "Synthetic cancellation",
  });
  const refund = (
    await db
      .from("consultation_payments")
      .select("status")
      .eq("order_id", order)
      .single()
  ).data;
  assert.equal(refund.status, "refund_pending");
  await api(
    "/api/consultations/room",
    patient,
    { id: first.consultationId },
    409,
  );
  console.log(
    "PASS meeting-time guard, explicit missing-video configuration state, cancellation and durable full-refund requirement",
  );
  for (const root of ["patient", "provider"]) {
    const who = root === "patient" ? patient : provider;
    const html = await fetch(base + "/" + root + "/tools/hospitals", {
      headers: { Cookie: who.cookie },
    }).then((r) => r.text());
    assert.equal(
      (html.match(/<h1(?:\s|>)/g) || []).length,
      1,
      "one hospital page heading in " + root,
    );
  }
  console.log("PASS embedded hospital directories have one page heading");
  const session = (await api("/api/ai/sessions", patient, {})).session;
  const reply = await fetch(base + "/api/ai/orchestrate", {
    method: "POST",
    headers: { Cookie: patient.cookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: session.id,
      message:
        "I would like a video visit from home before I fly to India. What happens next, and how do I pay?",
      requestId: randomUUID(),
      language: "en",
      currency: "USD",
    }),
    signal: AbortSignal.timeout(60000),
  });
  assert.equal(reply.status, 200);
  const stream = await reply.text();
  assert.ok(!stream.includes('"type":"error"'), stream);
  assert.match(stream, /"type":"answer"/);
  assert.match(stream, /appointment|consultation|specialist/i);
  console.log(
    "PASS free-form consultation question through the authenticated assistant",
  );
  const french = await fetch(base + "/api/ai/orchestrate", {
    method: "POST",
    headers: { Cookie: patient.cookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: session.id,
      message: "Peux-tu me montrer mes rendez-vous déjà enregistrés ?",
      requestId: randomUUID(),
      language: "fr",
      currency: "EUR",
    }),
    signal: AbortSignal.timeout(60000),
  });
  assert.equal(french.status, 200);
  const frenchText = await french.text();
  assert.ok(!frenchText.includes('"type":"error"'), frenchText);
  assert.ok(
    frenchText.includes(first.consultationId) ||
      frenchText.includes(duplicate.consultationId),
    "free-form French question must retrieve the patient’s real appointments",
  );
  console.log(
    "PASS multilingual free-form appointment lookup, beyond English starter prompts",
  );

  console.log(
    "Consultation integration complete. External Razorpay checkout, Gmail delivery and LiveKit media require the user configuration.",
  );
} finally {
  if (files.length)
    assert.ifError((await db.storage.from("case-vault").remove(files)).error);
  const owned = users.length
    ? await db.from("cases").select("id").in("patient_id", users)
    : { data: [] };
  for (const c of owned.data || []) {
    await db
      .from("notifications")
      .delete()
      .like("link_url", "%" + c.id + "%");
  }
  if (users.length) {
    const work = await db
      .from("workspace_items")
      .select("id")
      .in("owner_id", users);
    if (work.data?.length) {
      await db
        .from("workspace_events")
        .delete()
        .in(
          "item_id",
          work.data.map((w) => w.id),
        );
      await db
        .from("workspace_items")
        .delete()
        .in(
          "id",
          work.data.map((w) => w.id),
        );
    }
    const versions = await db
      .from("teleconsultations")
      .select("id")
      .in("patient_id", users);
    if (versions.data?.length)
      await db
        .from("consultation_note_versions")
        .delete()
        .in(
          "consultation_id",
          versions.data.map((c) => c.id),
        );
    const appointments = await db
      .from("teleconsultations")
      .select("id")
      .in("patient_id", users);
    for (const c of appointments.data || [])
      await db
        .from("notifications")
        .delete()
        .like("link_url", "%" + c.id + "%");
    assert.ifError(
      (await db.from("document_access_events").delete().in("owner_id", users))
        .error,
    );
    assert.ifError(
      (await db.from("cases").delete().in("patient_id", users)).error,
    );
    await db.from("notifications").delete().in("user_id", users);
    await db.from("ai_sessions").delete().in("user_id", users);
    const auditCleanup = await db
      .from("audit_logs")
      .delete()
      .in("actor_id", users);
    assert.ifError(auditCleanup.error);
    const profileCleanup = await db
      .from("user_profiles")
      .delete()
      .in("id", users);
    assert.ifError(profileCleanup.error);
    for (const id of users)
      assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
  console.log("Removed synthetic consultation records and accounts.");
}
