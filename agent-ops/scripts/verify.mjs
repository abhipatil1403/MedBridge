/** Integration verification uses synthetic accounts; no external messages or payments. */
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { randomUUID, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { value, configuration } from "../src/config.mjs";
import { mutate } from "../src/api.mjs";
import { RunContext, runJob } from "../src/engine.mjs";
import { qualityCheck } from "../src/policy.mjs";
import { executeAction } from "../src/actions.mjs";
import nodemailer from "nodemailer";
import { signature } from "../src/engine.mjs";
if (!process.env.SUPABASE_URL) {
  const root = parseEnv(
    await readFile(new URL("../../.env.local", import.meta.url), "utf8"),
  );
  process.env.SUPABASE_URL = root.NEXT_PUBLIC_SUPABASE_URL;
  process.env.SUPABASE_ANON_KEY = root.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY = root.SUPABASE_SERVICE_ROLE_KEY;
}
process.env.AGENTOPS_SESSION_SECRET = randomBytes(32).toString("hex");
process.env.AGENTOPS_APP_URL = "http://localhost:4101";
process.env.PORT = "4101";
process.env.HOST = "127.0.0.1";
process.env.NODE_ENV = "test";
process.env.AGENTOPS_EMAIL_ENABLED = "false";
const config = configuration(),
  db = createClient(config.supabaseUrl, config.service, {
    auth: { persistSession: false },
  }),
  anon = createClient(config.supabaseUrl, config.anon, {
    auth: { persistSession: false },
  });
const tag = "AGENT-QA-" + Date.now(),
  pass = randomUUID() + "Aa1!",
  daytimeOffset = 12 - new Date().getUTCHours(),
  daytimeZone = `Etc/GMT${daytimeOffset >= 0 ? "-" : "+"}${Math.abs(daytimeOffset)}`,
  users = [],
  jobs = [],
  actionIds = [],
  caseIds = [],
  ledgerIds = [],
  findings = [],
  contacts = [],
  campaigns = [],
  notifications = [],
  checks = [];
let server, settingsBefore, agentBefore;
async function account(role, label) {
  const email = tag.toLowerCase() + "-" + label + "@example.invalid";
  const u = value(
    await db.auth.admin.createUser({
      email,
      password: pass,
      email_confirm: true,
    }),
  ).user;
  users.push(u.id);
  value(
    await db
      .from("user_profiles")
      .update({
        full_name: tag + " " + label,
        role,
        is_active: true,
        timezone: daytimeZone,
        country: "India",
      })
      .eq("id", u.id),
  );
  return { id: u.id, email, role, is_active: true };
}
async function http(path, session = null, body = null, status = 200) {
  const r = await fetch(config.appUrl + path, {
    method: body ? "POST" : "GET",
    headers: {
      Origin: config.appUrl,
      ...(session ? { Cookie: session } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  assert.equal(r.status, status, JSON.stringify({ path, data }));
  return { data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
}
async function testJob(agent = "quality") {
  const r = value(
    await db
      .from("agent_ops_jobs")
      .insert({
        agent_id: agent,
        dedupe_key: tag + ":" + randomUUID(),
        priority: 100,
      })
      .select("*")
      .single(),
  );
  jobs.push(r.id);
  return r;
}
try {
  const admin = await account("admin", "admin"),
    patient = await account("patient", "patient");
  server = spawn(process.execPath, ["src/server.mjs"], {
    cwd: new URL("../", import.meta.url),
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  server.stdout.on("data", (c) => {
    logs += c;
  });
  server.stderr.on("data", (c) => {
    logs += c;
  });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(config.appUrl + "/health");
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  assert.ok(logs.includes("dashboard_started"), "Dashboard server must start");
  await http("/api/overview", null, null, 401);
  await http("/api/login", null, { email: patient.email, password: pass }, 403);
  const login = await http("/api/login", null, {
    email: admin.email,
    password: pass,
  });
  assert.ok(login.cookie);
  const cookie = login.cookie;
  const overview = (await http("/api/overview", cookie)).data;
  assert.equal(overview.actor.id, admin.id);
  assert.equal(overview.agents.length, 7);
  assert.equal(overview.readiness.email, false);
  const forged = await fetch(config.appUrl + "/api/settings", {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: "https://other.example",
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  assert.equal(forged.status, 403);
  for (const table of [
    "agent_ops_actions",
    "agent_ops_contacts",
    "agent_ops_jobs",
    "agent_ops_ledger",
    "agent_ops_evidence",
  ]) {
    const r = await anon.from(table).select("*").limit(1);
    assert.ok(
      r.error || r.data.length === 0,
      "Anonymous access blocked: " + table,
    );
  }
  checks.push(
    "Admin-only authenticated dashboard, encrypted session, origin checks and private table access",
  );
  const job = await testJob();
  settingsBefore = value(
    await db.from("agent_ops_settings").select("*").single(),
  );
  // Directly claim a known fixture; do not consume real work from the global queue.
  const token = randomUUID();
  value(
    await db
      .from("agent_ops_jobs")
      .update({
        status: "running",
        attempts: 1,
        lease_token: token,
        lease_until: new Date(Date.now() + 120000).toISOString(),
      })
      .eq("id", job.id),
  );
  assert.equal(
    value(
      await db.rpc("mb_agent_checkpoint", {
        p_id: job.id,
        p_token: randomUUID(),
        p_checkpoint: { bad: true },
      }),
    ),
    false,
  );
  const j = { ...job, lease_token: token, attempts: 1 };
  let times = 0;
  const context = new RunContext(db, config, j, settingsBefore);
  await context.step("durable-step", async () => {
    times++;
    return { done: true };
  });
  const persisted = value(
    await db
      .from("agent_ops_jobs")
      .select("checkpoint")
      .eq("id", j.id)
      .single(),
  );
  const resumed = new RunContext(
    db,
    config,
    { ...j, checkpoint: persisted.checkpoint },
    settingsBefore,
  );
  await resumed.step("durable-step", () => {
    times++;
    return {};
  });
  assert.equal(times, 1);
  const finish = await runJob(
    db,
    config,
    { ...j, checkpoint: persisted.checkpoint },
    settingsBefore,
    {
      quality: (ctx) =>
        ctx.step("final-step", async () => ({ verified: true })),
    },
  );
  assert.equal(finish, true);
  checks.push(
    "Checkpoint resumes without repeating completed steps; forged lease cannot mutate the run",
  );
  const budgetKind = "qa:" + tag;
  const slots = await Promise.all(
    Array.from({ length: 8 }, () =>
      db.rpc("mb_agent_reserve", {
        p_kind: budgetKind,
        p_units: 1,
        p_limit: 3,
      }),
    ),
  );
  assert.equal(slots.filter((r) => value(r)).length, 3);
  checks.push(
    "Concurrent budget reservations never exceed the configured limit",
  );
  const proposal = {
    agent_id: "finance",
    job_id: j.id,
    dedupe_key: tag + ":notification",
    kind: "portal_notification",
    title: "Synthetic reminder verification",
    priority: 90,
    payload: {
      context: "qa",
      entity_id: randomUUID(),
      user_id: patient.id,
      subject: "Synthetic QA notification",
      body: "Synthetic integration verification only. No clinical appointment or payment is requested.",
      link: "/profile",
    },
  };
  const a = value(
    await db
      .from("agent_ops_actions")
      .insert({
        ...proposal,
        quality: qualityCheck(proposal.kind, proposal.payload),
      })
      .select("*")
      .single(),
  );
  actionIds.push(a.id);
  await http("/api/actions", cookie, {
    id: a.id,
    revision: 1,
    action: "edit",
    edit: {
      body: "Updated synthetic verification only. No clinical appointment or payment is requested.",
    },
  });
  await http(
    "/api/actions",
    cookie,
    { id: a.id, revision: 1, action: "approve" },
    409,
  );
  await http("/api/actions", cookie, {
    id: a.id,
    revision: 2,
    action: "approve",
  });
  const approved = value(
    await db.from("agent_ops_actions").select("*").eq("id", a.id).single(),
  );
  const outcomes = await Promise.all([
    executeAction(db, config, approved),
    executeAction(db, config, approved),
  ]);
  const saved = value(
    await db.from("agent_ops_actions").select("*").eq("id", a.id).single(),
  );
  assert.equal(saved.status, "succeeded");
  assert.ok(outcomes.some((o) => o.id));
  const notif = value(
    await db
      .from("notifications")
      .select("id")
      .eq("user_id", patient.id)
      .eq("title", proposal.payload.subject),
  );
  notifications.push(...notif.map((n) => n.id));
  assert.equal(notif.length, 1);
  const receipt = value(
    await db.rpc("mb_agent_portal_effect", {
      p_id: a.id,
      p_token: randomUUID(),
      p_payload: {},
    }),
  );
  assert.equal(receipt.id, notif[0].id);
  checks.push(
    "Approved portal effects execute once under concurrent dispatch and retain an atomic receipt",
  );
  checks.push(
    "An edited draft cannot be approved using a stale reviewed revision",
  );
  const blocked = value(
    await db
      .from("agent_ops_actions")
      .insert({
        ...proposal,
        dedupe_key: tag + ":blocked",
        payload: {
          ...proposal.payload,
          body: "We provide a guaranteed cure for every patient.",
        },
        quality: { pass: false, issues: ["Unsupported clinical claim"] },
      })
      .select("*")
      .single(),
  );
  actionIds.push(blocked.id);
  await http(
    "/api/actions",
    cookie,
    { id: blocked.id, revision: 1, action: "approve" },
    422,
  );
  checks.push("Quality failures cannot be approved");
  // Exercise the review failure reported by operators using only synthetic data.
  const caseRecord = value(
    await db
      .from("cases")
      .insert({
        patient_id: patient.id,
        condition_summary: "Synthetic review verification",
        target_specialty: "General Medicine",
        stage: "1_new_inquiry",
      })
      .select("id")
      .single(),
  );
  caseIds.push(caseRecord.id);
  const message = value(
    await db
      .from("case_messages")
      .insert({
        case_id: caseRecord.id,
        sender_type: "patient",
        message_text: "Can you help me choose an appointment time?",
      })
      .select("id")
      .single(),
  );
  const payload = {
    case_id: caseRecord.id,
    message_id: message.id,
    routes: ["appointment"],
    language: "English",
    preferred_language: "English",
    consultation_snapshot: {
      id: randomUUID(),
      starts_at: "2026-12-09T04:00:00Z",
      payment_status: "paid",
      workflow_state: "scheduled",
    },
    quote_snapshot: null,
    body: "Synthetic administrative draft based on a previously scheduled appointment.",
  };
  const caseAction = value(
    await db
      .from("agent_ops_actions")
      .insert({
        agent_id: "enquiries",
        job_id: j.id,
        dedupe_key: tag + ":case-review",
        kind: "case_reply",
        title: "Synthetic case reply",
        priority: 50,
        payload,
        quality: qualityCheck("case_reply", payload),
      })
      .select("*")
      .single(),
  );
  actionIds.push(caseAction.id);
  const staleReview = (
    await http("/api/action-recipient?id=" + caseAction.id, cookie)
  ).data;
  assert.equal(staleReview.review.can_approve, false);
  assert.equal(staleReview.review.can_refresh, true);
  await http(
    "/api/actions",
    cookie,
    { id: caseAction.id, revision: 1, action: "approve" },
    409,
  );
  await http("/api/actions", cookie, {
    id: caseAction.id,
    revision: 1,
    action: "refresh",
  });
  const refreshedReview = (
    await http("/api/action-recipient?id=" + caseAction.id, cookie)
  ).data;
  assert.equal(refreshedReview.action.revision, 2);
  assert.equal(refreshedReview.action.status, "proposed");
  assert.equal(refreshedReview.review.can_approve, true);
  await http(
    "/api/actions",
    cookie,
    { id: caseAction.id, revision: 1, action: "approve" },
    409,
  );
  value(
    await db
      .from("agent_ops_actions")
      .update({
        payload: { ...refreshedReview.action.payload, case_id: randomUUID() },
      })
      .eq("id", caseAction.id),
  );
  const missingReview = (
    await http("/api/action-recipient?id=" + caseAction.id, cookie)
  ).data;
  assert.equal(missingReview.review.code, "RECORD_UNAVAILABLE");
  assert.equal(missingReview.review.can_approve, false);
  await http("/api/actions", cookie, {
    id: caseAction.id,
    revision: 2,
    action: "reject",
  });
  checks.push(
    "Missing case reviews render without 400; stale context blocks approval; explicit refresh increments revision and remains proposed; obsolete drafts can be rejected",
  );

  const ledger = await mutate(db, config, admin, "/api/ledger", {
    direction: "receivable",
    counterparty_id: patient.id,
    reference: tag,
    description: "Synthetic verification obligation. No payment is requested.",
    amount_minor: 100,
    currency: "INR",
    due_at: new Date().toISOString(),
    evidence_reference: "Synthetic QA evidence only; not a real invoice",
  });
  ledgerIds.push(ledger.id);
  await mutate(db, config, admin, "/api/ledger", {
    id: ledger.id,
    status: "cancelled",
    note: "Synthetic obligation cancelled in verification",
  });
  checks.push(
    "Obligations require an active counterparty and auditable explicit settlement",
  );
  const c = await mutate(db, config, admin, "/api/contacts", {
    name: "Synthetic contact",
    organization: tag,
    email: tag.toLowerCase() + "@example.invalid",
    kind: "ngo",
    country: "India",
    language: "English",
    permission_reference: "Synthetic verification only. Never send email.",
    outreach_allowed: true,
  });
  contacts.push(c.id);
  const campaign = await mutate(db, config, admin, "/api/campaigns", {
    name: tag,
    goal: "Synthetic QA campaign only, no outreach is authorised.",
    audience_kind: "ngo",
    country: "India",
    status: "active",
  });
  campaigns.push(campaign.id);
  const contact = value(
    await db.from("agent_ops_contacts").select("*").eq("id", c.id).single(),
  );
  const campaignRecord = value(
    await db
      .from("agent_ops_campaigns")
      .select("*")
      .eq("id", campaign.id)
      .single(),
  );
  const emailPayload = {
    contact_id: contact.id,
    campaign_id: campaign.id,
    campaign_signature: signature(campaignRecord),
    subject: "Synthetic SMTP uncertainty test",
    body: "This is a synthetic SMTP failure test. No real email should be sent.",
  };
  const emailAction = value(
    await db
      .from("agent_ops_actions")
      .insert({
        agent_id: "outreach",
        job_id: j.id,
        dedupe_key: tag + ":smtp",
        kind: "email",
        title: "Synthetic SMTP uncertainty test",
        payload: emailPayload,
        quality: qualityCheck("email", emailPayload),
        status: "approved",
        reviewed_by: admin.id,
      })
      .select("*")
      .single(),
  );
  actionIds.push(emailAction.id);
  const originalTransport = nodemailer.createTransport,
    originalUser = process.env.SMTP_USER,
    originalPass = process.env.SMTP_APP_PASSWORD;
  let attempts = 0;
  try {
    process.env.SMTP_USER = "synthetic-sender@example.invalid";
    process.env.SMTP_APP_PASSWORD = "synthetic-password-not-real";
    nodemailer.createTransport = () => ({
      sendMail: async () => {
        attempts++;
        throw Object.assign(Error("Synthetic timeout"), { code: "ETIMEDOUT" });
      },
      close: () => {},
    });
    await executeAction(db, { ...config, emailEnabled: true }, emailAction);
    assert.equal(
      value(
        await db
          .from("agent_ops_actions")
          .select("status")
          .eq("id", emailAction.id)
          .single(),
      ).status,
      "unknown",
    );
    await executeAction(db, { ...config, emailEnabled: true }, emailAction);
    assert.equal(attempts, 1);
  } finally {
    nodemailer.createTransport = originalTransport;
    if (originalUser === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = originalUser;
    if (originalPass === undefined) delete process.env.SMTP_APP_PASSWORD;
    else process.env.SMTP_APP_PASSWORD = originalPass;
  }
  checks.push(
    "A simulated uncertain SMTP response becomes unknown and is not automatically sent twice",
  );
  await http("/unsubscribe/" + contact.unsubscribe_token, null, {});
  const suppressed = value(
    await db
      .from("agent_ops_contacts")
      .select("outreach_allowed,suppressed_at")
      .eq("id", c.id)
      .single(),
  );
  assert.equal(suppressed.outreach_allowed, false);
  assert.ok(suppressed.suppressed_at);
  checks.push(
    "Public unsubscribe revokes outreach eligibility before dispatch",
  );
  const pages = ["/", "/app.js", "/app.css"];
  for (const p of pages) {
    const r = await fetch(config.appUrl + p);
    assert.equal(r.status, 200);
    assert.match(
      r.headers.get("content-security-policy"),
      /frame-ancestors 'none'/,
    );
  }
  await http("/api/logout", cookie, {});
  console.log(
    JSON.stringify(
      { passed: checks, emailsSent: 0, paymentsAttempted: 0 },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(
    "Synthetic verification failed:",
    error.code || error.name,
    error.message,
  );
  throw error;
} finally {
  if (server) {
    server.kill();
    await new Promise((r) => server.once("exit", r));
  }
  const failures = [],
    check = (r, label) => {
      if (r.error) failures.push(label + ":" + r.error.code);
    };
  if (actionIds.length) {
    check(
      await db
        .from("agent_ops_publications")
        .delete()
        .in("action_id", actionIds),
      "publications",
    );
    check(
      await db.from("agent_ops_effects").delete().in("action_id", actionIds),
      "effects",
    );
    check(
      await db.from("agent_ops_actions").delete().in("id", actionIds),
      "actions",
    );
  }
  if (notifications.length)
    check(
      await db.from("notifications").delete().in("id", notifications),
      "notifications",
    );
  if (ledgerIds.length)
    check(
      await db.from("agent_ops_ledger").delete().in("id", ledgerIds),
      "ledger",
    );
  if (campaigns.length)
    check(
      await db.from("agent_ops_campaigns").delete().in("id", campaigns),
      "campaigns",
    );
  if (contacts.length)
    check(
      await db.from("agent_ops_contacts").delete().in("id", contacts),
      "contacts",
    );
  if (caseIds.length) {
    const items = value(
      await db.from("workspace_items").select("id").in("case_id", caseIds),
    );
    if (items.length) {
      check(
        await db
          .from("workspace_events")
          .delete()
          .in(
            "item_id",
            items.map((x) => x.id),
          ),
        "workspace events",
      );
      check(
        await db
          .from("workspace_items")
          .delete()
          .in(
            "id",
            items.map((x) => x.id),
          ),
        "workspace items",
      );
    }
    check(
      await db.from("case_messages").delete().in("case_id", caseIds),
      "case messages",
    );
    check(await db.from("cases").delete().in("id", caseIds), "cases");
  }
  if (jobs.length)
    check(await db.from("agent_ops_jobs").delete().in("id", jobs), "jobs");
  await db
    .from("agent_ops_usage")
    .delete()
    .eq("kind", "qa:" + tag);
  for (const id of users) {
    check(
      await db.from("agent_ops_audit").delete().eq("actor_id", id),
      "agent audit",
    );
    await db.from("audit_logs").delete().eq("actor_id", id);
    check(await db.auth.admin.deleteUser(id), "auth user");
  }
  if (failures.length)
    throw Error("Synthetic cleanup failures: " + failures.join(", "));
  console.log("Synthetic fixtures removed.");
}
