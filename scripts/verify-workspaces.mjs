/** Read-only route and session verification; no patient records are modified. */
import assert from "node:assert/strict";
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100";
const password = process.env.MEDBRIDGE_ROLE_PASSWORD;
if (!password) throw Error("MEDBRIDGE_ROLE_PASSWORD required");
const roles = [
  ["patient", "patient", "/patient/cases", "My cases"],
  ["operations", "ops", "/ops/cases", "Care operations"],
  ["provider", "provider", "/provider", "Hospital workspace"],
  ["compliance", "compliance", "/compliance", "Reviews &amp; privacy"],
  ["partner", "partner", "/partner", "Transport assignments"],
  ["admin", "admin", "/admin", "Administration"],
];
const cookies = {};
async function page(root, path, heading) {
  const response = await fetch(base + path, {
    headers: { Cookie: cookies[root] },
    redirect: "manual",
    signal: AbortSignal.timeout(60000),
  });
  assert.equal(response.status, 200, path + " loads without redirect");
  const html = await response.text();
  assert.ok(
    html.includes('class="portal-workspace"'),
    path + " retains the workspace frame",
  );
  assert.ok(html.includes(heading), path + " expected content");
  assert.ok(
    !html.includes('"digest":'),
    path + " has no server render failure",
  );
  const nav = html.match(
    /<nav aria-label="Workspace navigation"[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(nav, path + " navigation is present");
  for (const match of nav.matchAll(/href="([^"]+)"/g))
    assert.ok(
      match[1].startsWith(`/${root}`),
      path + " sidebar keeps the current workspace",
    );
  const visible = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]*>/g, " ");
  assert.doesNotMatch(
    visible,
    /Groq|Live SLA Scanner|Multi-Step Workflow|Privacy Shield Active|Medical PHI Stripped|Commercial Firewall Active|Governance Console|\bRoot\b/,
  );
  return html;
}
for (const [account, root, home, heading] of roles) {
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: account + "@medbridge.com", password }),
  });
  assert.equal(login.status, 200, account + " sign in");
  cookies[root] = login.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  await page(root, home, heading);
  await page(root, `/${root}/tools/hospitals`, "Care, in the right place.");
  await page(root, `/${root}/tools/profile`, "Your account.");
  console.log(
    "PASS " +
      root +
      " dashboard, embedded directory, account and scoped navigation",
  );
}
for (const [path, heading] of [
  ["/admin/operations", "Care operations"],
  ["/admin/reviews", "Review queue"],
  ["/admin/transport", "Transport assignments"],
  ["/admin/intake", "Call intake"],
  ["/admin/providers", "Hospital management"],
  ["/admin/accounts", "Patient &amp; staff profiles"],
])
  await page("admin", path, heading);
for (const [path, heading] of [
  ["/patient/tools/cost-comparison", ""],
  ["/patient/tools/compare", ""],
  ["/patient/tools/book-flights", ""],
  ["/patient/tools/visa", "Your document checklist"],
  ["/ops/tools/doctors", ""],
  ["/ops/tools/treatments", ""],
])
  await page(path.split("/")[1], path, heading);
console.log(
  "PASS admin operational screens and patient planning tools stay in their workspace",
);
const unauthorized = await fetch(base + "/admin/operations", {
  headers: { Cookie: cookies.patient },
  redirect: "manual",
});
assert.equal(unauthorized.status, 307);
assert.match(unauthorized.headers.get("location"), /\/patient\/cases$/);
const anonymous = await fetch(base + "/patient/tools/hospitals", {
  redirect: "manual",
});
assert.equal(anonymous.status, 307);
assert.match(anonymous.headers.get("location"), /\/login\?next=/);
console.log("PASS anonymous and wrong-role route guards");
