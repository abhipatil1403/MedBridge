/** Synthetic accounts; read-only portal requests. No mail, payment or patient data changes. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local", quiet: true });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3101";
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const password = randomUUID() + "Aa1!",
  tag = "navigation-" + Date.now(),
  ids = [];
function ok(result) {
  assert.ifError(result.error);
  return result.data;
}
async function page(path, cookie) {
  const response = await fetch(base + path, {
    headers: { cookie },
    redirect: "manual",
    signal: AbortSignal.timeout(60000),
  });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.equal(
    (html.match(/class="portal-workspace"/g) || []).length,
    1,
    path + " has one portal frame",
  );
  assert(!html.includes('"digest":'), path + " no server failure");
  assert(
    !html.includes("/workspace/tools/profile"),
    path + " no invalid account link",
  );
  return html;
}
try {
  for (const [role, root] of [
    ["admin", "admin"],
    ["patient", "patient"],
    ["doctor", "provider"],
    ["provider_owner", "provider"],
    ["coordinator", "ops"],
    ["case_manager", "ops"],
    ["compliance_reviewer", "compliance"],
    ["local_partner", "partner"],
    ["family_co_decider", "patient"],
  ]) {
    const email = `${tag}-${role}@example.invalid`;
    const user = ok(
      await db.auth.admin.createUser({ email, password, email_confirm: true }),
    ).user;
    ids.push(user.id);
    ok(
      await db.from("user_profiles").upsert({
        id: user.id,
        email,
        full_name: "Synthetic navigation",
        role,
        is_active: true,
      }),
    );
    const login = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(login.status, 200, role + " login");
    const cookie = login.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    if (role === "admin") {
      const overview = await page("/admin", cookie);
      assert(
        overview.includes("Across your care network"),
        "admin overview is rendered",
      );
      const accounts = await page("/admin/accounts", cookie);
      assert(
        accounts.includes("Search accounts") && accounts.includes("All roles"),
        "account search and role filter are rendered",
      );
      for (const section of ["team", "availability", "sharing", "intake"]) {
        const response = await fetch(
          base + "/api/workspace?section=" + section,
          { headers: { cookie } },
        );
        assert.equal(response.status, 200, section + " workspace read");
        const data = await response.json();
        assert.deepEqual(
          data.items,
          [],
          section + " omits unrelated care actions",
        );
      }
    }
    const account = await page(`/${root}/tools/profile`, cookie);
    assert(account.includes("Your contact details"), role + " profile content");
    const security = await page(`/${root}/tools/security`, cookie);
    assert(
      security.includes("Two-step verification"),
      role + " embedded security",
    );
    await page("/profile", cookie);
    await page("/profile/security", cookie);
    const shared = await page("/workspace/support", cookie);
    assert(
      shared.includes(`href="/${root}/tools/profile"`),
      role + " account link from shared page",
    );
    assert(
      shared.includes(`href="/${root}/tools/security"`),
      role + " security link from shared page",
    );
    console.log("PASS " + role + ": account, security and shared navigation");
  }
} finally {
  if (ids.length) {
    ok(await db.from("notifications").delete().in("user_id", ids));
    ok(await db.from("audit_logs").delete().in("actor_id", ids));
    ok(await db.from("user_profiles").delete().in("id", ids));
    for (const id of ids) ok(await db.auth.admin.deleteUser(id));
  }
  console.log("Removed synthetic navigation accounts.");
}
