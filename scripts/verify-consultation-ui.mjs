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
