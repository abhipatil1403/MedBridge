/** Verify booking identity, participant privacy, appointment fields and headers with temporary accounts. No payment, email or video test. */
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
  files = [],
  chatFiles = [];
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
  const { data: candidates, error } = await db
    .from("doctors")
    .select("id,primary_hospital_id,full_name")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .gt("teleconsult_fee_usd", 0)
    .not("primary_hospital_id", "is", null)
    .limit(100);
  assert.ifError(error);
  const { data: linked, error: linkError } = await db
    .from("user_profiles")
    .select("affiliated_doctor_id,affiliated_hospital_id")
    .in("role", ["doctor", "provider_owner"])
    .eq("is_active", true);
  assert.ifError(linkError);
  const doctor = candidates.find(
    (d) =>
      !linked.some(
        (p) =>
          p.affiliated_doctor_id === d.id ||
          p.affiliated_hospital_id === d.primary_hospital_id,
      ),
  );
  assert.ok(
    doctor,
    "Choose an unclaimed specialist/hospital so verification sends no real staff emails",
  );
  const [patient, other, specialist, provider, foreignProvider] =
    await Promise.all([
      account("patient", "patient", {
        phone: "+910000000000",
        country: "India",
      }),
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
  await api("/api/consultations/identity", null, undefined, 401);
  const identity = await api("/api/consultations/identity", patient);
  assert.equal(identity.actor.id, patient.id);
  assert.equal(Object.hasOwn(identity, "appointments"), false);
  console.log(
    "PASS lightweight booking identity, authenticated and history-free",
  );
  const first = await api("/api/cases/book-consult", patient, {
    doctorId: doctor.id,
    consultType: "video",
    requestId: randomUUID(),
    conditionNotes: tag + " private question",
    preferredStart: new Date(Date.now() + 86400000).toISOString(),
    timezone: "Asia/Kolkata",
  });
  cases.push(first.caseId);
  const previewBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=",
    "base64",
  );
  const vault = await api("/api/vault/upload-url", patient, {
    caseId: first.caseId,
    name: "synthetic-preview.png",
    size: previewBytes.length,
    category: "medical_report",
  });
  files.push(vault.path);
  const uploadClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } },
  );
  assert.ifError(
    (
      await uploadClient.storage
        .from("case-vault")
        .uploadToSignedUrl(vault.path, vault.token, previewBytes, {
          contentType: "image/png",
        })
    ).error,
  );
  const report = (
    await api("/api/vault/upload", patient, {
      receipt: vault.receipt,
      analyzeWithAi: false,
    })
  ).document;
  const privatePreview =
    "/api/consultations/document?id=" +
    first.consultationId +
    "&documentId=" +
    report.id;
  const reportView = await fetch(base + privatePreview, {
    headers: { Cookie: specialist.cookie },
    redirect: "manual",
  });
  assert.equal(reportView.status, 307);
  assert.deepEqual(
    Buffer.from(
      await fetch(reportView.headers.get("location")).then((r) =>
        r.arrayBuffer(),
      ),
    ),
    previewBytes,
  );
  await api(privatePreview, other, undefined, 404);
  console.log(
    "PASS actual image report upload, private preview bytes and unrelated-account denial",
  );

  for (const actor of [patient, specialist, provider]) {
    const list = await api("/api/consultations", actor);
    const c = list.appointments.find((c) => c.id === first.consultationId);
    assert.ok(c);
    assert.equal(c.patient.id, patient.id);
    assert.equal(c.patient.phone, "+910000000000");
    assert.equal(c.patient_questions, tag + " private question");
    const detail = (
      await api("/api/consultations?id=" + first.consultationId, actor)
    ).appointment;
    assert.equal(detail.patient.email, c.patient.email);
  }
  for (const actor of [other, foreignProvider]) {
    const list = await api("/api/consultations", actor);
    assert.ok(!list.appointments.some((c) => c.id === first.consultationId));
    await api(
      "/api/consultations?id=" + first.consultationId,
      actor,
      undefined,
      404,
    );
  }
  console.log(
    "PASS patient details and question reach assigned doctor and hospital; unrelated accounts denied",
  );
  const detailPage = await fetch(
    base + "/patient/tools/appointments/" + first.consultationId,
    { headers: { Cookie: patient.cookie } },
  );
  const html = await detailPage.text();
  assert.equal(detailPage.status, 200);
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1);
  assert.match(html, /workspace-header-title[^>]*title="Appointment details"/);
  assert.match(
    html,
    /<a(?=[^>]*href="\/")(?=[^>]*aria-label="MedBridge India home")[^>]*>/,
  );
  for (const root of ["patient", "provider"]) {
    const who = root === "patient" ? patient : provider;
    const h = await fetch(base + "/" + root + "/tools/hospitals", {
      headers: { Cookie: who.cookie },
    }).then((r) => r.text());
    assert.equal((h.match(/<h1(?:\s|>)/g) || []).length, 1);
    assert.match(h, /workspace-header-title/);
  }
  const providerHtml = await fetch(base + "/provider?tab=consultations", {
    headers: { Cookie: provider.cookie },
  }).then((r) => r.text());
  assert.match(providerHtml, /private question/);
  assert.match(providerHtml, /Booked by/);
  assert.ok(providerHtml.includes(patient.id));
  const home = await fetch(base + "/", {
    headers: { Cookie: patient.cookie },
    redirect: "manual",
  });
  assert.equal(home.status, 200);
  console.log(
    "PASS compact header, one heading per portal, brand always links to landing, hospital list displays booking details",
  );

  const brief =
    "Second-opinion decision brief\n\nCurrent plan:\nSynthetic current plan\n\nWhat matters to me:\nDiscuss recovery\n\nQuestions for the specialist:\nSynthetic follow-up questions\n\nRecords I can share:\nImaging reports";
  const written = await api("/api/cases/book-consult", patient, {
    doctorId: doctor.id,
    consultType: "written_opinion",
    requestId: randomUUID(),
    conditionNotes: brief,
    timezone: "Asia/Kolkata",
  });
  cases.push(written.caseId);
  const pending = (
    await api("/api/consultations?id=" + written.consultationId, specialist)
  ).appointment;
  assert.equal(pending.patient_questions, brief);
  await api("/api/consultations", specialist, {
    id: written.consultationId,
    action: "complete",
    notes: "Synthetic specialist review for comparison verification.",
  });
  const comparison = await fetch(
    base + "/patient/tools/appointments/" + written.consultationId,
    { headers: { Cookie: patient.cookie } },
  ).then((r) => r.text());
  assert.match(comparison, /opinion-comparison/);
  assert.match(comparison, /Synthetic current plan/);
  assert.match(comparison, /Synthetic specialist review/);
  assert.match(comparison, /Download decision brief/);
  console.log(
    "PASS persisted second-opinion brief, real specialist completion and patient comparison/export view",
  );
  const browserStorage = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } },
  );
  for (const owner of [provider, patient]) {
    const session = (await api("/api/ai/sessions", owner, {})).session;
    const content =
      "Synthetic report for private attachment verification. No medical information.";
    const ticket = await api("/api/ai/documents", owner, {
      action: "prepare",
      sessionId: session.id,
      name: "synthetic-report.txt",
      size: Buffer.byteLength(content),
    });
    chatFiles.push(ticket.path);
    const upload = await browserStorage.storage
      .from("case-documents")
      .uploadToSignedUrl(ticket.path, ticket.token, Buffer.from(content), {
        contentType: "text/plain",
      });
    assert.ifError(upload.error);
    const payload = {
      action: "finalize",
      sessionId: session.id,
      receipt: ticket.receipt,
    };
    const saved = await api("/api/ai/documents", owner, payload);
    const card = saved.message.cards.find((c) => c.type === "document");
    assert.ok(card.text.includes("Synthetic report"));
    const history = await api("/api/ai/sessions?id=" + session.id, owner);
    assert.ok(history.messages.some((m) => m.id === saved.message.id));
    if (owner === provider) {
      assert.equal(
        ticket.caseId,
        undefined,
        "Staff uploads do not create patient cases",
      );
      const duplicate = await api("/api/ai/documents", owner, payload);
      assert.equal(duplicate.message.id, saved.message.id);
      const url =
        "/api/ai/documents?sessionId=" + session.id + "&documentId=" + card.id;
      const view = await fetch(base + url, {
        headers: { Cookie: owner.cookie },
        redirect: "manual",
      });
      assert.equal(view.status, 307);
      assert.equal(
        await fetch(view.headers.get("location")).then((r) => r.text()),
        content,
      );
      await api(url, other, undefined, 404);
      const otherSession = (await api("/api/ai/sessions", owner, {})).session;
      await api(
        "/api/ai/documents",
        owner,
        { ...payload, sessionId: otherSession.id },
        403,
      );
    } else {
      assert.ok(ticket.caseId);
      const doc = await db
        .from("case_documents")
        .select("id,storage_bucket")
        .eq("case_id", ticket.caseId)
        .eq("storage_path", ticket.path)
        .single();
      assert.ifError(doc.error);
      assert.equal(doc.data.storage_bucket, "case-documents");
    }
  }
  console.log(
    "PASS real signed staff/patient uploads, extracted text, retained chat history, private preview, replay ownership and duplicate safety",
  );
} finally {
  if (chatFiles.length)
    assert.ifError(
      (await db.storage.from("case-documents").remove(chatFiles)).error,
    );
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
    const appointments = await db
      .from("teleconsultations")
      .select("id")
      .in("patient_id", users);
    for (const c of appointments.data || [])
      await db
        .from("notifications")
        .delete()
        .like("link_url", "%" + c.id + "%");
    await db.from("cases").delete().in("patient_id", users);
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
