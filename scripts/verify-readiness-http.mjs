import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local", quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3101",
  tag = "readiness-" + Date.now(),
  password = randomUUID() + "Aa1!",
  ids = [],
  caseIds = [],
  businessIds = [];
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const ok = (r) => {
  assert.ifError(r.error);
  return r.data;
};
async function api(path, actor, body, status = 200) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(actor ? { cookie: actor.cookie } : {}),
      origin: base,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(60000),
  });
  const b = await r.json();
  assert.equal(r.status, status, path + ": " + JSON.stringify(b));
  return b;
}
async function account(role, suffix) {
  const email = tag + "-" + suffix + "@example.invalid",
    r = ok(
      await db.auth.admin.createUser({ email, password, email_confirm: true }),
    );
  ids.push(r.user.id);
  ok(
    await db.from("user_profiles").upsert({
      id: r.user.id,
      email,
      full_name: "Synthetic " + suffix,
      role,
      is_active: true,
      timezone: "Asia/Kolkata",
    }),
  );
  const response = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  return {
    id: r.user.id,
    email,
    cookie: response.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  };
}
try {
  const patient = await account("patient", "patient"),
    other = await account("patient", "caregiver"),
    admin = await account("admin", "admin"),
    partner = await account("local_partner", "partner");
  await api("/api/workspace?section=care", null, undefined, 401);
  await api("/api/workspace?section=operations", patient, undefined, 403);
  await api("/api/ai/dedupe-inquiries", patient, { email: patient.email }, 403);
  const ticket = (
    await api("/api/workspace", patient, {
      section: "support",
      action: "create",
      kind: "ticket",
      title: "Synthetic support request",
      description: "Synthetic service resolution only",
    })
  ).item;
  assert.equal(ticket.owner_id, patient.id);
  await api(
    "/api/workspace?section=support&item=" + ticket.id,
    other,
    undefined,
    404,
  );
  await api(
    "/api/workspace",
    patient,
    {
      section: "support",
      action: "transition",
      id: ticket.id,
      version: ticket.version,
      status: "resolved",
      note: "Patient must not resolve as staff",
    },
    400,
  );
  const resolved = (
    await api("/api/workspace", admin, {
      section: "support",
      action: "transition",
      id: ticket.id,
      version: ticket.version,
      status: "resolved",
      note: "Synthetic resolution provided",
    })
  ).item;
  await api(
    "/api/workspace",
    patient,
    {
      section: "support",
      action: "comment",
      id: ticket.id,
      version: 1,
      note: "Stale comment",
    },
    400,
  );
  const reopened = (
    await api("/api/workspace", patient, {
      section: "support",
      action: "transition",
      id: ticket.id,
      version: resolved.version,
      status: "open",
      note: "Please review the remaining concern",
    })
  ).item;
  assert.equal(reopened.status, "open");
  console.log(
    "PASS role enforcement, ticket ownership, stale edits and reopen",
  );
  await api(
    "/api/workspace",
    patient,
    {
      section: "intake",
      action: "intake",
      patientName: "Synthetic minor",
      dateOfBirth: "2020-01-01",
      confirmed: true,
    },
    400,
  );
  await api("/api/workspace", patient, {
    section: "intake",
    action: "intake",
    patientName: "Synthetic minor",
    dateOfBirth: "2020-01-01",
    guardianName: "Synthetic parent",
    guardianRelationship: "Parent",
    guardianConfirmed: true,
    allergies: "No known allergies",
    confirmed: true,
  });
  const intake = await api("/api/workspace?section=intake", patient);
  assert.equal(intake.intake.patient_name, "Synthetic minor");
  await api(
    "/api/workspace?section=intake&patientId=" + patient.id,
    other,
    undefined,
    403,
  );
  console.log("PASS minor guardian confirmation and patient intake isolation");
  const c = ok(
    await db
      .from("cases")
      .insert({
        patient_id: patient.id,
        condition_summary: "Synthetic case for permission verification",
        target_specialty: "General Medicine",
        stage: "1_new_inquiry",
      })
      .select("id")
      .single(),
  );
  caseIds.push(c.id);
  await api("/api/workspace", patient, {
    section: "caregivers",
    action: "delegate",
    caseId: c.id,
    email: other.email,
    scope: "progress",
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    consent: true,
  });
  const grants = await api("/api/workspace?section=caregivers", other);
  const grant = grants.grants.find((g) => g.case_id === c.id);
  assert(grant);
  const shared = await api("/api/caregiver?grant=" + grant.id, other);
  assert.equal(shared.case.id, c.id);
  assert.deepEqual(shared.documents, []);
  await api("/api/workspace", patient, {
    section: "caregivers",
    action: "revoke-delegate",
    id: grant.id,
  });
  await api("/api/caregiver?grant=" + grant.id, other, undefined, 404);
  console.log(
    "PASS explicit caregiver consent, limited progress access and revocation",
  );
  const privacy = (
    await api("/api/workspace", patient, {
      section: "privacy",
      action: "create",
      kind: "privacy",
      title: "Synthetic personal vault deletion",
      description: "No clinical records in scope",
    })
  ).item;
  await api(
    "/api/workspace",
    patient,
    {
      section: "privacy",
      action: "transition",
      id: privacy.id,
      version: privacy.version,
      status: "ready",
      note: "Self approval attempt",
    },
    400,
  );
  const ready = (
    await api("/api/workspace", admin, {
      section: "privacy",
      action: "transition",
      id: privacy.id,
      version: privacy.version,
      status: "ready",
      note: "Synthetic empty vault deletion approved",
    })
  ).item;
  await api("/api/workspace/privacy", admin, {
    id: privacy.id,
    version: ready.version,
    note: "Synthetic empty vault deletion with explicit scope",
    confirm: "DELETE PERSONAL VAULT",
  });
  const completed = await api(
    "/api/workspace?section=privacy&item=" + privacy.id,
    patient,
  );
  assert.equal(completed.item.status, "completed");
  assert.equal(completed.item.data.scope, "personal_vault_only");
  console.log(
    "PASS privacy review, execution receipt and honest retained-record scope",
  );
  for (const section of [
    "care",
    "support",
    "intake",
    "caregivers",
    "sharing",
    "finance",
    "services",
    "privacy",
  ])
    await api("/api/workspace?section=" + section, patient);
  const metrics = await api("/api/workspace?section=operations", admin);
  assert.equal(typeof metrics.metrics.linkedSpecialists, "number");
  const html = await fetch(base + "/workspace/support", {
    headers: { cookie: patient.cookie },
  });
  assert.equal(html.status, 200);
  assert((await html.text()).includes("Support &amp; resolutions"));
  console.log(
    "PASS private workspace sections, operational metrics and server-rendered portal",
  );
} finally {
  const items = ids.length
    ? ok(await db.from("workspace_items").select("id").in("owner_id", ids))
    : [];
  const itemIds = items.map((i) => i.id);
  if (itemIds.length)
    ok(await db.from("workspace_events").delete().in("item_id", itemIds));
  if (itemIds.length)
    ok(await db.from("workspace_items").delete().in("id", itemIds));
  if (ids.length) {
    for (const table of ["clinical_intake_versions", "clinical_intakes"])
      ok(await db.from(table).delete().in("owner_id", ids));
    ok(await db.from("caregiver_grants").delete().in("patient_id", ids));
    ok(await db.from("cases").delete().in("patient_id", ids));
    ok(await db.from("notifications").delete().in("user_id", ids));
    ok(await db.from("audit_logs").delete().in("actor_id", ids));
    ok(await db.from("user_profiles").delete().in("id", ids));
    for (const id of ids) ok(await db.auth.admin.deleteUser(id));
  }
  console.log(
    "Removed synthetic readiness accounts and records. No email, payment or live video attempted.",
  );
}
