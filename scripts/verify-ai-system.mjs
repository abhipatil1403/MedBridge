/** End-to-end synthetic accounts and records only. Every fixture is removed in finally. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local" });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100",
  rolePassword = process.env.MEDBRIDGE_ROLE_PASSWORD;
if (!rolePassword) throw Error("MEDBRIDGE_ROLE_PASSWORD required");
const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  ),
  tag = "AICHECK" + Date.now(),
  users = [],
  files = [];
const password = randomUUID() + "aA1!";
async function account(suffix) {
  const email = `${tag.toLowerCase()}-${suffix}@example.invalid`,
    r = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
  if (r.error) throw r.error;
  users.push(r.data.user.id);
  const p = await db.from("user_profiles").upsert({
    id: r.data.user.id,
    email,
    full_name: `${tag} ${suffix}`,
    role: "patient",
    phone: "+000000000",
    country: "Test country",
    preferred_language: "English",
    is_active: true,
  });
  if (p.error) throw p.error;
  return { id: r.data.user.id, email, password };
}
async function login(user) {
  const r = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...user, next: "/ai" }),
  });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.redirectUrl, "/ai");
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
async function api(path, cookie, body, expected = 200, method) {
  const r = await fetch(base + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      "Content-Type": "application/json",
      Origin: new URL(base).origin,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(60000),
  });
  const d = await r.json();
  assert.equal(r.status, expected, `${path}: ${JSON.stringify(d)}`);
  return d;
}
async function turn(cookie, sessionId, message) {
  const r = await fetch(base + "/api/ai/orchestrate", {
    method: "POST",
    headers: {
      Cookie: cookie,
      "Content-Type": "application/json",
      Origin: new URL(base).origin,
    },
    body: JSON.stringify({
      sessionId,
      message,
      requestId: randomUUID(),
      currency: "USD",
      language: "en",
    }),
    signal: AbortSignal.timeout(60000),
  });
  assert.equal(r.status, 200);
  const text = await r.text(),
    events = text
      .split("\n\n")
      .filter((s) => s.startsWith("data: "))
      .map((s) => JSON.parse(s.slice(6)));
  assert.ok(
    !events.some((e) => e.type === "error"),
    JSON.stringify(events.filter((e) => e.type === "error")),
  );
  assert.ok(events.some((e) => e.type === "answer"));
  return events;
}
function pdf() {
  const lines = ["%PDF-1.4\n"],
    offset = [0];
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 400] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const content =
    "BT /F1 15 Tf 40 320 Td (Synthetic report: Patient-reported knee pain. No diagnosis.) Tj ET";
  objects.push(
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  );
  for (let i = 0; i < objects.length; i++) {
    offset.push(Buffer.byteLength(lines.join("")));
    lines.push(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }
  const xref = Buffer.byteLength(lines.join(""));
  lines.push(
    `xref\n0 6\n0000000000 65535 f \n${offset
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`,
  );
  return Buffer.from(lines.join(""));
}
try {
  const [a, b] = await Promise.all([account("A"), account("B")]);
  const [cookieA, cookieB, ops, admin, provider] = await Promise.all([
    login(a),
    login(b),
    login({ email: "operations@medbridge.com", password: rolePassword }),
    login({ email: "admin@medbridge.com", password: rolePassword }),
    login({ email: "provider@medbridge.com", password: rolePassword }),
  ]);
  const unauth = await fetch(base + "/ai", { redirect: "manual" });
  assert.equal(unauth.status, 307);
  assert.match(unauth.headers.get("location"), /\/login\?next=/);
  for (const endpoint of [
    "/api/ai/sessions",
    "/api/ai/escalations",
    "/api/ai/orchestrate",
    "/api/ai/chat",
    "/api/ai/patient-chat",
    "/api/ai/documents",
    "/api/ai/audit-quotes",
    "/api/ai/compliance-scan",
    "/api/ai/dedupe-inquiries",
    "/api/ai/dedupe-scan",
    "/api/ai/draft-hospital-quote",
    "/api/ai/match-partner",
    "/api/ai/moderate-review",
    "/api/ai/next-questions",
    "/api/ai/ops-copilot",
    "/api/ai/orchestrate-case",
    "/api/ai/recovery-checkin",
    "/api/ai/analyze-document",
  ]) {
    await api(
      endpoint,
      "",
      endpoint.includes("sessions") || endpoint.includes("escalations")
        ? undefined
        : { message: "test" },
      401,
    );
  }
  await api("/api/ai/sessions", `medbridge_user_id=${a.id}`, undefined, 401);
  await api("/api/ai/watchdog", "", undefined, 401);
  const oldChat = {
    accountId: a.id,
    key: `medbridge_conversations_v1:${a.id}:general:old-test`,
    title: "Saved browser fixture",
    messages: [
      { role: "user", content: "An earlier synthetic conversation" },
      { role: "assistant", content: "An earlier synthetic reply" },
    ],
  };
  const imported = await api("/api/ai/history/import", cookieA, oldChat);
  assert.equal(
    (await api("/api/ai/history/import", cookieA, oldChat)).sessionId,
    imported.sessionId,
  );
  await api("/api/ai/history/import", cookieB, oldChat, 403);
  const importedMessages = (
    await api("/api/ai/sessions?id=" + imported.sessionId, cookieA)
  ).messages;
  assert.equal(importedMessages.length, 2);
  assert.equal(importedMessages[0].source, "browser_import");
  await api(
    "/api/ai/sessions",
    cookieA,
    { id: imported.sessionId },
    200,
    "DELETE",
  );
  assert.equal(
    (await api("/api/ai/history/import", cookieA, oldChat)).sessionId,
    null,
  );
  console.log("PASS private, idempotent import of previous browser history");
  const workspace = await fetch(base + "/ai", { headers: { Cookie: cookieA } });
  assert.equal(workspace.status, 200);
  assert.match(await workspace.text(), /How can MedBridge help/);
  const s = (await api("/api/ai/sessions", cookieA, {})).session;
  await api("/api/ai/sessions?id=" + s.id, cookieB, undefined, 404);
  await api(
    "/api/ai/sessions",
    cookieB,
    { id: s.id, title: "Intrusion" },
    404,
    "PATCH",
  );
  await api(
    "/api/ai/orchestrate",
    cookieB,
    { sessionId: s.id, message: "Read this chat" },
    404,
  );
  await api("/api/ai/sessions?id=" + s.id, admin, undefined, 404);
  console.log(
    "PASS real-session authentication, post-login /ai redirect and foreign-session denial including admin chat scope",
  );
  const knee = await turn(cookieA, s.id, "Knee replacement treatment");
  assert.ok(
    knee
      .find((e) => e.type === "answer")
      .message.cards.some((c) => c.type === "treatment" && /Knee/.test(c.name)),
  );
  const search = await turn(cookieA, s.id, "Find accredited cardiac hospitals");
  assert.ok(
    search.some(
      (e) => e.type === "activity" && e.step.label.includes("hospital"),
    ),
  );
  assert.ok(
    search
      .find((e) => e.type === "answer")
      .message.cards.some((c) => c.type === "hospital"),
  );
  const costs = await turn(
    cookieA,
    s.id,
    "Compare CABG costs in India versus US and UAE using planning benchmarks.",
  );
  assert.ok(
    costs
      .find((e) => e.type === "answer")
      .message.cards.some(
        (c) => c.type === "costs" && /Illustrative/.test(c.notice),
      ),
  );
  const costCard = costs
    .find((e) => e.type === "answer")
    .message.cards.find((c) => c.type === "costs");
  assert.deepEqual(
    costCard.values.map((v) => v.name),
    ["India", "United States", "United Arab Emirates"],
  );
  const handoff = await turn(
    cookieA,
    s.id,
    "Connect me with a human coordinator.",
  );
  const card = handoff
    .find((e) => e.type === "answer")
    .message.cards.find((c) => c.type === "handoff");
  assert.ok(card?.id);
  const caseId = card.case_id;
  const caseList = await turn(cookieA, s.id, "What are my cases");
  assert.ok(
    caseList
      .find((e) => e.type === "answer")
      .message.cards.some((c) => c.type === "case" && c.id === caseId),
  );
  console.log(
    "PASS exact reported treatment, accredited cardiac hospital, three-country CABG and case-list prompts",
  );
  const durable = await api("/api/ai/sessions?id=" + s.id, cookieA);
  assert.ok(durable.messages.length >= 6);
  await api(
    "/api/ai/sessions",
    cookieA,
    { id: s.id, title: "Synthetic saved chat" },
    200,
    "PATCH",
  );
  await api(
    "/api/ai/orchestrate",
    cookieB,
    {
      sessionId: (await api("/api/ai/sessions", cookieB, {})).session.id,
      caseId,
      message: "Expose this case",
    },
    404,
  );
  await api("/api/ai/escalations?id=" + card.id, cookieA, undefined, 403);
  const queue = await api("/api/ai/escalations?id=" + card.id, ops);
  assert.ok(
    queue.escalations[0].chat_transcript.some((m) =>
      m.content.includes("human coordinator"),
    ),
  );
  await api("/api/ai/escalations", ops, {
    id: card.id,
    reply: `${tag}: coordinator received your request.`,
  });
  assert.ok(
    (await api("/api/ai/sessions?id=" + s.id, cookieA)).messages.some((m) =>
      m.content.includes("coordinator received"),
    ),
  );
  await api("/api/ai/escalations", admin, { id: card.id, reply: "Race" }, 409);
  console.log(
    "PASS live agent tools, streamed activity, saved history and genuine coordinator claim/reply with full shared transcript",
  );
  const sessionB = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } },
  );
  const signed = await sessionB.auth.signInWithPassword({
    email: b.email,
    password,
  });
  if (signed.error) throw signed.error;
  for (const [table, column] of [
    ["ai_sessions", "user_id"],
    ["ai_messages", "user_id"],
    ["escalations", "patient_id"],
    ["recovery_checkins", "patient_id"],
  ]) {
    const r = await sessionB.from(table).select("id").eq(column, a.id);
    assert.ifError(r.error);
    assert.deepEqual(r.data, []);
  }
  console.log(
    "PASS database RLS isolates all four private AI and recovery tables",
  );
  const content = pdf(),
    ticket = await api("/api/ai/documents", cookieA, {
      action: "prepare",
      sessionId: s.id,
      name: "synthetic-report.pdf",
      size: content.length,
    });
  files.push(ticket.path);
  const upload = await db.storage
    .from("case-documents")
    .uploadToSignedUrl(ticket.path, ticket.token, content, {
      contentType: "application/pdf",
    });
  if (upload.error) throw upload.error;
  const doc = await api("/api/ai/documents", cookieA, {
    action: "finalize",
    sessionId: s.id,
    receipt: ticket.receipt,
  });
  assert.ok(doc.document.id);
  assert.ok(doc.message.cards[0].text.includes("Synthetic report"), doc.notice);
  await api(
    "/api/ai/documents",
    cookieB,
    { action: "finalize", sessionId: s.id, receipt: ticket.receipt },
    404,
  );
  const signedFile = await api("/api/vault/signed-url", cookieA, {
    storagePath: ticket.path,
  });
  assert.equal((await fetch(signedFile.signedUrl)).status, 200);
  console.log(
    "PASS private signed report upload, real PDF extraction, original preview and foreign-session denial",
  );
  const update = await db
    .from("cases")
    .update({ stage: "8_in_treatment" })
    .eq("id", caseId)
    .eq("patient_id", a.id);
  if (update.error) throw update.error;
  const date = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);
  await api("/api/ai/recovery", cookieA, { action: "schedule", caseId, date });
  const schedule = await api("/api/ai/recovery?caseId=" + caseId, cookieA);
  assert.equal(schedule.checkins.length, 5);
  await api("/api/ai/recovery?caseId=" + caseId, cookieB, undefined, 404);
  await api("/api/ai/recovery", cookieA, {
    id: schedule.checkins[0].id,
    notes: "Synthetic baseline",
    labValues: [{ metric: "Example marker", value: 10, unit: "u" }],
  });
  const changed = await api("/api/ai/recovery", cookieA, {
    id: schedule.checkins[1].id,
    notes: "Synthetic follow-up",
    labValues: [{ metric: "Example marker", value: 15, unit: "u" }],
  });
  assert.equal(changed.review_requested, true);
  await api("/api/ai/recovery", cookieA, {
    id: schedule.checkins[4].id,
    notes: "Synthetic annual update",
    labValues: [],
  });
  assert.ok(
    (await api("/api/ai/recovery?caseId=" + caseId, cookieA)).checkins.some(
      (r) => r.milestone_days === 730,
    ),
  );
  console.log(
    "PASS persisted recovery milestones, measurement-change handoff and continuing annual schedule",
  );
  await api("/api/ai/escalations", ops, { id: card.id, resolve: true });
  const hydrated = await api("/api/ai/sessions?id=" + s.id, cookieA);
  assert.equal(
    hydrated.messages
      .flatMap((m) => m.cards || [])
      .find((c) => c.type === "handoff" && c.id === card.id).status,
    "resolved",
  );
  console.log(
    "PASS saved handoff cards reflect the current coordinator status",
  );
  await api("/api/ai/sessions", cookieA, { id: s.id }, 200, "DELETE");
  assert.equal(
    (
      await db
        .from("escalations")
        .select("session_id,chat_transcript")
        .eq("id", card.id)
        .single()
    ).data.session_id,
    null,
  );
  console.log(
    "PASS conversation deletion retains the shared coordinator handoff record",
  );
  const privateCase = await db
    .from("cases")
    .select("id")
    .eq("patient_id", a.id)
    .limit(1)
    .single();
  const unauthorizedDraft = await fetch(base + "/api/ai/draft-hospital-quote", {
    method: "POST",
    headers: { Cookie: provider, "Content-Type": "application/json" },
    body: JSON.stringify({ caseId: privateCase.data.id }),
  });
  assert.equal(unauthorizedDraft.status, 400);
} finally {
  if (files.length) await db.storage.from("case-documents").remove(files);
  if (users.length) {
    const cases = await db.from("cases").select("id").in("patient_id", users);
    for (const c of cases.data || [])
      await db.from("notifications").delete().like("link_url", `%${c.id}%`);
    await db.from("escalations").delete().in("patient_id", users);
    await db.from("recovery_checkins").delete().in("patient_id", users);
    await db.from("cases").delete().in("patient_id", users);
    await db.from("ai_sessions").delete().in("user_id", users);
    await db.from("notifications").delete().in("user_id", users);
    await db.from("user_profiles").delete().in("id", users);
    for (const id of users) await db.auth.admin.deleteUser(id);
  }
  console.log("Synthetic AI verification fixtures removed.");
}
