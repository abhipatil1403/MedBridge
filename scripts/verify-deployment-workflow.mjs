/**
 * Production-mode integration check using existing MedBridge role accounts.
 * Creates synthetic case/file/notification fixtures and removes them in finally.
 * Set VERIFY_BASE_URL and MEDBRIDGE_ROLE_PASSWORD; Supabase admin env is required.
 * VERIFY_SKIP_UPLOADS=1 skips the already-verified 6 MiB / 20 MiB transfer checks.
 */
import assert from "node:assert/strict";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
config({ path: ".env.local", quiet: true });
config({ quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100";
const password = process.env.MEDBRIDGE_ROLE_PASSWORD;
if (!password) throw new Error("MEDBRIDGE_ROLE_PASSWORD required");
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const anon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false } },
);
const cases = [],
  paths = [],
  entities = [];
const fixtureDoctors = [],
  fixtureReviews = [],
  fixtureApps = [],
  fixtureAudit = [],
  fixtureNotices = [];
const marker = "Workflow verification " + crypto.randomUUID().slice(0, 8);
async function workspaceHtml(role, path) {
  const r = await fetch(base + path, {
    headers: { Cookie: sessions[role] },
    signal: AbortSignal.timeout(90000),
  });
  assert.equal(r.status, 200, path);
  const text = await r.text();
  assert.ok(!text.includes('"digest":'), path + " renders");
  return text;
}
const sessions = {};
async function call(role, path, body, expected = 200) {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(sessions[role] ? { Cookie: sessions[role] } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(90000),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { text: text.slice(0, 100) };
  }
  assert.equal(res.status, expected, path + " " + JSON.stringify(data));
  return data;
}
async function login(role, email) {
  const res = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(res.status, 200, role + " sign in");
  sessions[role] = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const profile = await call(role, "/api/auth/current-user");
  assert.ok(profile.profile?.id);
  return profile.profile;
}
async function stream(role, tables) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 25000);
  const res = await fetch(
    base + "/api/realtime?tables=" + encodeURIComponent(tables),
    { headers: { Cookie: sessions[role] }, signal: abort.signal },
  );
  assert.equal(res.status, 200, role + " realtime");
  assert.match(res.headers.get("content-type"), /text\/event-stream/);
  const reader = res.body.getReader();
  let text = "";
  while (!text.includes("event: ready")) {
    const x = await reader.read();
    if (x.done) throw new Error("Stream ended before ready");
    text += new TextDecoder().decode(x.value);
  }
  clearTimeout(timer);
  return { abort, reader };
}
try {
  const patient = await login("patient", "patient@medbridge.com");
  const ops = await login("ops", "operations@medbridge.com");
  const provider = await login("provider", "provider@medbridge.com");
  const compliance = await login("compliance", "compliance@medbridge.com");
  const partner = await login("partner", "partner@medbridge.com");
  const adminProfile = await login("admin", "admin@medbridge.com");
  const noticesBefore = await admin
    .from("notifications")
    .select("id")
    .in("user_id", [
      patient.id,
      ops.id,
      provider.id,
      compliance.id,
      partner.id,
      adminProfile.id,
    ]);
  assert.ifError(noticesBefore.error);
  const priorNoticeIds = new Set((noticesBefore.data || []).map((n) => n.id));
  globalThis.workflowNoticeBaseline = priorNoticeIds;
  globalThis.workflowRoleIds = [
    patient.id,
    ops.id,
    provider.id,
    compliance.id,
    partner.id,
    adminProfile.id,
  ];
  console.log("PASS six role sign-ins");
  for (const role of [
    "compliance",
    "partner",
    "patient",
    "provider",
    "ops",
    "admin",
  ]) {
    const event = await stream(role, "cases,notifications");
    event.abort.abort();
    await event.reader.cancel().catch(() => {});
    console.log("PASS " + role + " realtime handshake");
  }
  const result = await call("patient", "/api/quotes/free-quote", {
    notes: "Deployment verification only - synthetic inquiry",
    hospitalId: provider.affiliated_hospital_id,
    targetSpecialty: "General Medicine",
  });
  assert.ok(result.caseId);
  globalThis.workflowCaseNumber = result.caseNumber;
  cases.push(result.caseId);
  entities.push(result.caseId);
  const caseId = result.caseId;
  const { data: initial, error: initialError } = await admin
    .from("case_documents")
    .select("id")
    .eq("case_id", caseId);
  assert.ifError(initialError);
  assert.deepEqual(initial, []);
  const tracker = await fetch(base + result.trackerUrl, {
    headers: { Cookie: sessions.patient },
  });
  const html = await tracker.text();
  assert.equal(tracker.status, 200);
  assert.ok(!html.includes("Knee_MRI_Bilateral_2026.pdf"));
  assert.ok(!html.includes("Official_Hospital_Visa_Invitation_BLK.pdf"));
  assert.ok(html.includes("All cases"));
  assert.ok(html.includes("Your cases"));
  assert.ok(html.includes(`/patient/cases/${caseId}`));
  for (const [role, path] of [
    ["ops", `/ops/cases/${caseId}`],
    ["admin", `/admin/operations/${caseId}`],
  ]) {
    const response = await fetch(base + path, {
      headers: { Cookie: sessions[role] },
      redirect: "manual",
    });
    const content = await response.text();
    assert.equal(response.status, 200, "Case detail remains in its workspace");
    assert.ok(content.includes("All cases"));
    assert.ok(content.includes("Your cases"));
    assert.ok(!content.includes('"digest":'));
  }
  console.log(
    "PASS real case creation, persistent case navigation and admin case detail",
  );
  await call("ops", "/api/cases/request-visa-letter", { caseId }, 400);
  await call(
    "patient",
    "/api/vault/upload-url",
    { caseId, name: "oversize.pdf", size: 20 * 1024 * 1024 + 1 },
    400,
  );
  if (!process.env.VERIFY_SKIP_UPLOADS)
    for (const size of [6 * 1024 * 1024, 20 * 1024 * 1024]) {
      const ticket = await call("patient", "/api/vault/upload-url", {
        caseId,
        name: "deployment-verification-" + size + ".txt",
        size,
        category: "other",
      });
      paths.push(ticket.path);
      const blob = new Blob([new Uint8Array(size).fill(65)], {
        type: "text/plain",
      });
      const { error } = await anon.storage
        .from("case-vault")
        .uploadToSignedUrl(ticket.path, ticket.token, blob, {
          contentType: "text/plain",
        });
      assert.ifError(error);
      const uploaded = await call("patient", "/api/vault/upload", {
        receipt: ticket.receipt,
        analyzeWithAi: false,
      });
      assert.ok(uploaded.document?.id);
      entities.push(uploaded.document.id);
      const retry = await call("patient", "/api/vault/upload", {
        receipt: ticket.receipt,
      });
      assert.equal(retry.document.id, uploaded.document.id);
      const signed = await call("patient", "/api/vault/signed-url", {
        storagePath: ticket.path,
      });
      assert.match(signed.signedUrl, /https:/);
      console.log(
        "PASS direct private upload, finalize, retry and signed download " +
          size +
          " bytes",
      );
    }
  const { data: rfq, error: rfqError } = await admin
    .from("quote_requests")
    .select("id")
    .eq("case_id", caseId)
    .single();
  assert.ifError(rfqError);
  entities.push(rfq.id);
  const quote = await call("provider", "/api/quote-requests/submit-quote", {
    quoteRequestId: rfq.id,
    treatmentPlanSummary: "Synthetic deployment verification only",
    amountUsd: 100,
    stayDays: 1,
    inclusions: ["Verification fixture"],
    exclusions: [],
    validUntil: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
  });
  assert.ok(quote.quote.id);
  entities.push(quote.quote.id);
  await call("patient", "/api/quotes/accept", { quoteId: quote.quote.id }, 400);
  await call("ops", "/api/quotes/verify", { quoteId: quote.quote.id });
  const accepted = await call("patient", "/api/quotes/accept", {
    quoteId: quote.quote.id,
  });
  assert.equal(accepted.case.stage, "6_booking_confirmed");
  assert.equal(accepted.case.visa_invitation_status, "requested");
  assert.ok(!accepted.case.visa_letter_url);
  console.log(
    "PASS provider quote, coordinator verification, patient acceptance and real visa request sequence",
  );
  const providerHtml = await fetch(base + "/provider", {
    headers: { Cookie: sessions.provider },
  }).then((r) => r.text());
  assert.ok(providerHtml.includes(result.caseNumber));
  const { data: tasks, error: tasksError } = await admin
    .from("logistics_tasks")
    .select("id,partner_id,scheduled_at,payout_amount_usd")
    .eq("case_id", caseId);
  assert.ifError(tasksError);
  assert.ok(tasks.length);
  entities.push(...tasks.map((x) => x.id));
  const taskId = tasks[0].id;
  assert.equal(
    tasks[0].partner_id,
    null,
    "booking does not choose an arbitrary partner",
  );
  assert.equal(
    tasks[0].payout_amount_usd,
    null,
    "booking does not invent a payout",
  );
  await call(
    "partner",
    "/api/transport/assignment",
    { taskId, partnerId: partner.id },
    403,
  );
  await call(
    "patient",
    "/api/transport/assignment",
    { taskId, partnerId: partner.id },
    403,
  );
  await call(
    "provider",
    "/api/transport/assignment",
    { taskId, partnerId: partner.id },
    403,
  );
  await call(
    "ops",
    "/api/transport/assignment",
    { taskId, partnerId: partner.id, scheduledAt: null },
    400,
  );
  await call(
    "ops",
    "/api/transport/assignment",
    {
      taskId,
      partnerId: patient.id,
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    },
    400,
  );
  const assigned = await call("ops", "/api/transport/assignment", {
    taskId,
    partnerId: partner.id,
    scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    payoutUsd: 25,
    instructions: marker + " pickup",
    flightNumber: "VERIFY1",
  });
  assert.equal(assigned.task.partner_id, partner.id);
  assert.ok(
    (await workspaceHtml("partner", "/partner")).includes(marker + " pickup"),
    "partner sees actual assigned instructions",
  );
  assert.ok(
    (await workspaceHtml("admin", "/admin/transport")).includes(
      marker + " pickup",
    ),
    "admin sees assignments",
  );
  const moved = await call("partner", "/api/partner/task-status", {
    taskId,
    status: "en_route",
  });
  assert.equal(moved.task.status, "en_route");
  const completed = await call("partner", "/api/partner/task-status", {
    taskId,
    status: "completed",
  });
  assert.equal(completed.task.status, "completed");
  console.log("PASS partner dispatch updates");
  await call(
    "ops",
    "/api/transport/assignment",
    { taskId, partnerId: null },
    400,
  );
  assert.ok(
    (await workspaceHtml("admin", "/admin")).includes(result.caseNumber),
    "admin receives actual recent cases",
  );
  assert.ok(
    (await workspaceHtml("admin", "/admin/accounts")).includes(
      "partner@medbridge.com",
    ),
    "admin sees actual role profiles",
  );
  assert.ok(
    (
      await workspaceHtml(
        "admin",
        "/admin/providers?hospital=" + provider.affiliated_hospital_id,
      )
    ).includes(result.caseNumber),
    "admin can manage hospital requests",
  );
  console.log(
    "PASS genuine staff assignment, partner visibility, completion and admin cross-portal data",
  );

  const specialist = await call("provider", "/api/doctors/create", {
    hospitalId: provider.affiliated_hospital_id,
    fullName: marker + " Specialist",
    specialty: "General Medicine",
    qualifications: "MBBS - synthetic verification",
    registrationNumber: "VERIFY-ONLY",
    bio: marker + " factual professional summary",
    yearsOfExperience: 4,
    teleconsultFeeUsd: 20,
    languagesSpoken: ["English"],
  });
  fixtureDoctors.push(specialist.doctor.id);
  entities.push(specialist.doctor.id);
  assert.equal(
    specialist.doctor.professional_summary,
    marker + " factual professional summary",
  );
  assert.equal(specialist.doctor.registration_number, "VERIFY-ONLY");
  assert.equal(specialist.doctor.verification, "Disputed");
  const queued = await admin
    .from("compliance_reviews")
    .select("*")
    .eq("entity_id", specialist.doctor.id)
    .eq("status", "pending")
    .single();
  assert.ifError(queued.error);
  fixtureReviews.push(queued.data.id);
  entities.push(queued.data.id);
  assert.equal(queued.data.submitted_by, provider.id);
  assert.ok(
    (await workspaceHtml("compliance", "/compliance")).includes(
      marker + " Specialist",
    ),
    "compliance receives saved specialist",
  );
  await call(
    "patient",
    "/api/compliance/action",
    { reviewId: queued.data.id, action: "approved" },
    400,
  );
  await call(
    "compliance",
    "/api/compliance/action",
    {
      reviewId: queued.data.id,
      action: "approved",
      expectedText: "stale text",
    },
    400,
  );
  const revised = marker + " reviewed professional summary";
  const decision = await call("compliance", "/api/compliance/action", {
    reviewId: queued.data.id,
    action: "reworded",
    sanitizedText: revised,
    expectedText: queued.data.flagged_text,
    resolutionNotes: "Synthetic verification decision",
  });
  assert.equal(decision.review.status, "reworded");
  const persisted = await admin
    .from("doctors")
    .select("professional_summary,verification")
    .eq("id", specialist.doctor.id)
    .single();
  assert.ifError(persisted.error);
  assert.equal(persisted.data.professional_summary, revised);
  assert.equal(persisted.data.verification, "Reviewed");
  await call(
    "compliance",
    "/api/compliance/action",
    { reviewId: queued.data.id, action: "approved" },
    400,
  );
  await call("provider", "/api/doctors/update", {
    doctorId: specialist.doctor.id,
    qualifications: marker + " updated qualification",
  });
  const requeued = await admin
    .from("compliance_reviews")
    .select("id")
    .eq("entity_id", specialist.doctor.id)
    .eq("status", "pending")
    .single();
  assert.ifError(requeued.error);
  fixtureReviews.push(requeued.data.id);
  entities.push(requeued.data.id);
  console.log(
    "PASS provider submission, durable compliance queue, real rewrite, stale/repeated decision protection and re-review",
  );

  await call(
    "patient",
    "/api/ai/recovery-checkin",
    { caseId, daysPostOp: 2, symptomsText: marker + " recovery notes" },
    400,
  );
  await call("ops", "/api/cases/stage", {
    caseId,
    nextStage: "7_travel_planning",
  });
  await call("ops", "/api/cases/stage", {
    caseId,
    nextStage: "8_in_treatment",
  });
  const checkin = await call("patient", "/api/ai/recovery-checkin", {
    caseId,
    daysPostOp: 2,
    symptomsText: marker + " recovery notes",
  });
  assert.equal(checkin.assessment.severity_level, "REVIEW_PENDING");
  assert.equal(checkin.assessment.is_emergency, null);
  const lifetimeCheckin = await call("patient", "/api/ai/recovery-checkin", {
    caseId,
    daysPostOp: 12000,
    symptomsText: marker + " lifetime recovery follow-up",
  });
  assert.equal(
    lifetimeCheckin.assessment.severity_level,
    "REVIEW_PENDING",
    "recovery communication has no fixed year expiry",
  );
  assert.ok(
    (await workspaceHtml("provider", "/provider?tab=consultations")).includes(
      marker + " recovery notes",
    ),
    "treating provider sees actual recovery check-in",
  );
  const reply = await call("provider", "/api/cases/messages", {
    caseId,
    text: marker + " care team reply",
  });
  assert.equal(reply.message.sender_type, "doctor");
  assert.ok(
    (
      await workspaceHtml(
        "patient",
        "/patient/cases/" + caseId + "?tab=messages",
      )
    ).includes(marker + " care team reply"),
    "patient receives provider reply",
  );
  const feedback = await call("patient", "/api/ai/moderate-review", {
    caseId,
    rating: 4,
    reviewText: marker + " patient care feedback",
  });
  fixtureReviews.push(feedback.reviewId);
  entities.push(feedback.reviewId);
  assert.equal(feedback.moderation.moderation_status, "PENDING_REVIEW");
  assert.ok(
    (await workspaceHtml("compliance", "/compliance")).includes(
      marker + " patient care feedback",
    ),
  );
  const hospBefore = await admin
    .from("hospitals")
    .select("summary,verification,compliance")
    .eq("id", provider.affiliated_hospital_id)
    .single();
  assert.ifError(hospBefore.error);
  await call("compliance", "/api/compliance/action", {
    reviewId: feedback.reviewId,
    action: "approved",
    expectedText: marker + " patient care feedback",
  });
  const hospAfter = await admin
    .from("hospitals")
    .select("summary,verification,compliance")
    .eq("id", provider.affiliated_hospital_id)
    .single();
  assert.ifError(hospAfter.error);
  assert.deepEqual(
    hospAfter.data,
    hospBefore.data,
    "patient feedback decision cannot alter hospital profile",
  );
  console.log(
    "PASS real recovery updates, provider reply and patient feedback review without fabricated clinical or publishing results",
  );

  const privacy = await call("patient", "/api/patient/request-deletion", {
    reason: marker + " synthetic account review - no erasure requested",
  });
  fixtureAudit.push(privacy.request_id);
  entities.push(privacy.request_id);
  assert.ok(
    (await workspaceHtml("compliance", "/compliance?tab=privacy")).includes(
      marker + " synthetic account review",
    ),
  );
  await call(
    "patient",
    "/api/compliance/account-request",
    {
      requestId: privacy.request_id,
      status: "closed",
      notes: "Not authorized",
    },
    403,
  );
  const privacyDecision = await call(
    "compliance",
    "/api/compliance/account-request",
    {
      requestId: privacy.request_id,
      status: "closed",
      notes: marker + " verification finished; preserve account",
    },
  );
  fixtureAudit.push(privacyDecision.resolution.id);
  assert.equal(privacyDecision.resolution.metadata.status, "closed");
  const remains = await call("patient", "/api/auth/current-user");
  assert.equal(remains.profile.id, patient.id);
  const application = await call(
    "patient",
    "/api/partner-applications",
    {
      applicant_name: marker,
      organization_name: marker + " Transport",
      email: "verify-" + crypto.randomUUID().slice(0, 8) + "@example.com",
      phone: "0000000000",
      city: "Delhi",
      country: "India",
      partner_type: "Transport",
      services: "Synthetic transport verification only, please remove.",
      consent: "yes",
    },
    201,
  );
  fixtureApps.push(application.id);
  entities.push(application.id);
  const appDecision = await call("admin", "/api/admin/application", {
    applicationId: application.id,
    status: "approved",
  });
  assert.equal(appDecision.application.status, "approved");
  await call(
    "admin",
    "/api/admin/application",
    { applicationId: application.id, status: "approved" },
    400,
  );
  console.log(
    "PASS account request review, retained patient access and admin application decision",
  );
  const ev = await stream("compliance", "notifications");
  const { data: notice, error: noticeError } = await admin
    .from("notifications")
    .insert({
      user_id: compliance.id,
      title: "Deployment verification only",
      body: "Synthetic realtime fixture",
      is_read: false,
      link_url: "/compliance",
    })
    .select("id")
    .single();
  assert.ifError(noticeError);
  try {
    let text = "";
    const timeout = setTimeout(() => ev.abort.abort(), 20000);
    try {
      while (!text.includes("event: invalidate")) {
        const x = await ev.reader.read();
        if (x.done) break;
        text += new TextDecoder().decode(x.value);
      }
      assert.ok(
        text.includes("event: invalidate"),
        "Realtime change event delivered",
      );
      console.log(
        "PASS actual Supabase change propagated through server-sent events",
      );
    } finally {
      clearTimeout(timeout);
      ev.abort.abort();
      await ev.reader.cancel().catch(() => {});
    }
  } finally {
    await admin.from("notifications").delete().eq("id", notice.id);
  }
  const { data: foreignHospital } = await admin
    .from("hospitals")
    .select("id")
    .neq("id", provider.affiliated_hospital_id)
    .limit(1)
    .single();
  await call(
    "provider",
    "/api/provider/update-profile",
    { hospitalId: foreignHospital.id, bedCount: 10 },
    403,
  );
  console.log("PASS provider affiliation guard");
  console.log("ALL INTEGRATION CHECKS PASSED");
} finally {
  if (fixtureReviews.length) {
    const x = await admin
      .from("compliance_reviews")
      .delete()
      .in("id", fixtureReviews);
    assert.ifError(x.error);
  }
  if (fixtureDoctors.length) {
    const x = await admin.from("doctors").delete().in("id", fixtureDoctors);
    assert.ifError(x.error);
  }
  if (fixtureApps.length) {
    const x = await admin
      .from("partner_applications")
      .delete()
      .in("id", fixtureApps);
    assert.ifError(x.error);
  }
  if (fixtureAudit.length) {
    const x = await admin.from("audit_logs").delete().in("id", fixtureAudit);
    assert.ifError(x.error);
  }
  // Remove only notices tied to these fixtures, preserving concurrent real activity.
  if (globalThis.workflowNoticeBaseline) {
    const n = await admin
      .from("notifications")
      .select("id,body,link_url")
      .in("user_id", globalThis.workflowRoleIds);
    assert.ifError(n.error);
    const ids = (n.data || [])
      .filter(
        (n) =>
          !globalThis.workflowNoticeBaseline.has(n.id) &&
          (n.body?.includes(marker) ||
            cases.some((id) => n.link_url?.includes(id)) ||
            entities.some((id) => n.body?.includes(id)) ||
            cases.some((id) =>
              n.body?.includes(globalThis.workflowCaseNumber || "NEVER_MATCH"),
            )),
      )
      .map((n) => n.id);
    if (ids.length) {
      const x = await admin.from("notifications").delete().in("id", ids);
      assert.ifError(x.error);
    }
  }
  if (paths.length) {
    const x = await admin.storage.from("case-vault").remove(paths);
    assert.ifError(x.error);
  }
  for (const id of cases) {
    const { data: children } = await admin
      .from("logistics_tasks")
      .select("id")
      .eq("case_id", id);
    entities.push(...(children || []).map((x) => x.id));
    for (const table of [
      "visa_letters",
      "case_documents",
      "case_messages",
      "teleconsultations",
      "quotes",
      "quote_requests",
      "logistics_tasks",
    ]) {
      const x = await admin.from(table).delete().eq("case_id", id);
      if (x.error) console.error("CLEANUP " + table + ": " + x.error.message);
    }
    const n = await admin
      .from("notifications")
      .delete()
      .or("link_url.eq./patient/cases/" + id + ",link_url.eq./ops/cases/" + id);
    assert.ifError(n.error);
    const x = await admin.from("cases").delete().eq("id", id);
    assert.ifError(x.error);
  }
  if (entities.length) {
    const x = await admin.from("audit_logs").delete().in("entity_id", entities);
    assert.ifError(x.error);
  }
  console.log(
    "Removed synthetic verification cases, files, notifications and audit entries",
  );
}
