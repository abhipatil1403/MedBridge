/** Check deployed SMTP authentication without sending mail. Remove the temporary admin in finally. */
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local", quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100";
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const email = `smtpcheck-${randomUUID()}@example.invalid`,
  password = randomUUID() + "aA1!";
let id;
try {
  const created = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.ifError(created.error);
  id = created.data.user.id;
  assert.ifError(
    (
      await db
        .from("user_profiles")
        .upsert({
          id,
          email,
          role: "admin",
          full_name: "SMTP connection verification",
          is_active: true,
        })
    ).error,
  );
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, next: "/admin" }),
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const result = await fetch(base + "/api/consultations/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ action: "check-email" }),
    signal: AbortSignal.timeout(60000),
  });
  const data = await result.json();
  console.log(
    JSON.stringify({
      status: result.status,
      code: data.code,
      smtpCode: data.smtpCode,
      responseCode: data.responseCode,
      verified: data.verified,
      port: data.port,
      message: data.message || data.error,
    }),
  );
} finally {
  if (id) {
    assert.ifError(
      (await db.from("audit_logs").delete().eq("actor_id", id)).error,
    );
    assert.ifError(
      (await db.from("notifications").delete().eq("user_id", id)).error,
    );
    assert.ifError(
      (await db.from("user_profiles").delete().eq("id", id)).error,
    );
    assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
  console.log(
    "Removed temporary SMTP verification account. No email was sent.",
  );
}
