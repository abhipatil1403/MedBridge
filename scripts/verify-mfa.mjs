import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3101",
  email = "mfa-check-" + randomUUID() + "@example.invalid",
  password = randomUUID() + "Aa1!",
  url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
function totp(secret) {
  let bits = "";
  for (const c of secret.toUpperCase().replace(/=+$/, "")) {
    const i = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c);
    if (i < 0) throw Error("Invalid TOTP secret");
    bits += i.toString(2).padStart(5, "0");
  }
  const key = Buffer.from(
    (bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = createHmac("sha1", key).update(counter).digest(),
    offset = mac[mac.length - 1] & 15;
  return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1000000)
    .toString()
    .padStart(6, "0");
}
let id;
try {
  const r = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.ifError(r.error);
  id = r.data.user.id;
  assert.ifError(
    (
      await db
        .from("user_profiles")
        .upsert({
          id,
          email,
          full_name: "Synthetic MFA administrator",
          role: "admin",
          is_active: true,
        })
    ).error,
  );
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(login.status, 200);
  const weakCookie = login.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const jar = new Map(),
    client = createServerClient(
      url,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll: () => [...jar].map(([name, value]) => ({ name, value })),
          setAll: (values) => values.forEach((c) => jar.set(c.name, c.value)),
        },
      },
    );
  assert.ifError(
    (await client.auth.signInWithPassword({ email, password })).error,
  );
  const factor = await client.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Synthetic verification",
  });
  assert.ifError(factor.error);
  assert.ifError(
    (
      await client.auth.mfa.challengeAndVerify({
        factorId: factor.data.id,
        code: totp(factor.data.totp.secret),
      })
    ).error,
  );
  const denied = await fetch(base + "/api/workspace?section=operations", {
    headers: { cookie: weakCookie },
  });
  assert(
    [401, 403].includes(denied.status),
    "Password-only session must fail after MFA enrolment",
  );
  const strongCookie = [...jar].map(([k, v]) => k + "=" + v).join("; "),
    allowed = await fetch(base + "/api/workspace?section=operations", {
      headers: { cookie: strongCookie },
    });
  assert.equal(allowed.status, 200);
  const again = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal((await again.json()).redirectUrl, "/profile/security");
  console.log(
    "PASS real authenticator enrolment, TOTP challenge, AAL1 denial, AAL2 access and sign-in redirect.",
  );
  if (process.env.VERIFY_AGENTOPS_URL) {
    const agent = process.env.VERIFY_AGENTOPS_URL;
    const pending = await fetch(agent + "/api/login", {
      method: "POST",
      headers: { origin: agent, "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(pending.status, 202);
    const pendingCookie = pending.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const weak = await fetch(agent + "/api/overview", {
      headers: { cookie: pendingCookie },
    });
    assert.equal(weak.status, 401);
    const verified = await fetch(agent + "/api/mfa", {
      method: "POST",
      headers: {
        origin: agent,
        "content-type": "application/json",
        cookie: pendingCookie,
      },
      body: JSON.stringify({ code: totp(factor.data.totp.secret) }),
    });
    assert.equal(verified.status, 200);
    const authCookie = verified.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const overview = await fetch(agent + "/api/overview", {
      headers: { cookie: authCookie },
    });
    assert.equal(overview.status, 200);
    console.log(
      "PASS independent agent dashboard MFA challenge and authenticated access.",
    );
  }
} finally {
  if (id) {
    await db.from("notifications").delete().eq("user_id", id);
    await db.from("audit_logs").delete().eq("actor_id", id);
    assert.ifError(
      (await db.from("user_profiles").delete().eq("id", id)).error,
    );
    assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
  console.log(
    "Removed synthetic MFA identity; no credentials or TOTP secret logged.",
  );
}
