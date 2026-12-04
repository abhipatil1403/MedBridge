/** Synthetic catalogue fixtures only; removed in finally. No real provider edits. */
import assert from "node:assert/strict";
import fs from "node:fs";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local" });
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100",
  password = process.env.MEDBRIDGE_ROLE_PASSWORD;
if (!password) throw Error("MEDBRIDGE_ROLE_PASSWORD required");
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const fixtures = [],
  tag = "CATALOGUECHECK" + Date.now();
async function login(role) {
  const r = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: role + "@medbridge.com", password }),
  });
  assert.equal(r.status, 200);
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
async function action(cookie, body, status = 200) {
  const r = await fetch(base + "/api/admin/catalogue", {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, status, JSON.stringify(data));
  return data.record;
}
try {
  const [admin, patient, provider] = await Promise.all([
    login("admin"),
    login("patient"),
    login("provider"),
  ]);
  for (const cookie of [patient, provider]) {
    const r = await fetch(base + "/api/admin/catalogue?kind=hospitals", {
      headers: { Cookie: cookie },
    });
    assert.equal(r.status, 403);
    await action(
      cookie,
      { kind: "hospitals", action: "create", changes: { name: tag } },
      403,
    );
  }
  const anon = await fetch(base + "/api/admin/catalogue?kind=hospitals");
  assert.equal(anon.status, 401);
  console.log("PASS admin-only catalogue read and mutation guards");
  const h = await action(admin, {
    kind: "hospitals",
    action: "create",
    changes: {
      name: tag,
      city: "Test City",
      country: "India",
      summary: "Synthetic catalogue verification record.",
    },
  });
  fixtures.push(["hospitals", h.id]);
  assert.equal(h.is_active, false);
  let r = await fetch(base + "/hospital/" + h.slug);
  assert.equal(r.status, 404);
  const shown = await action(admin, {
    kind: "hospitals",
    action: "visibility",
    id: h.id,
    version: h.catalogue_version,
    isActive: true,
  });
  r = await fetch(base + "/hospital/" + h.slug);
  assert.equal(r.status, 200);
  r = await fetch(base + "/api/search?q=" + tag);
  assert.ok((await r.json()).hospitals.some((x) => x.id === h.id));
  const edited = await action(admin, {
    kind: "hospitals",
    action: "update",
    id: h.id,
    version: shown.catalogue_version,
    changes: { city: "Updated City" },
  });
  assert.equal(edited.city, "Updated City");
  await action(
    admin,
    {
      kind: "hospitals",
      action: "update",
      id: h.id,
      version: shown.catalogue_version,
      changes: { city: "Stale overwrite" },
    },
    409,
  );
  await action(
    admin,
    {
      kind: "hospitals",
      action: "delete",
      id: h.id,
      version: edited.catalogue_version,
      confirmName: "wrong",
    },
    400,
  );
  const hidden = await action(admin, {
    kind: "hospitals",
    action: "visibility",
    id: h.id,
    version: edited.catalogue_version,
    isActive: false,
  });
  r = await fetch(base + "/api/search?q=" + tag);
  assert.ok(!(await r.json()).hospitals.some((x) => x.id === h.id));
  console.log(
    "PASS persisted hospital edits, active toggle, search visibility, stale-update guard and typed deletion confirmation",
  );
  const d = await action(admin, {
    kind: "doctors",
    action: "create",
    changes: {
      full_name: tag + " Specialist",
      specialty: "Test",
      city: "Test City",
      country: "India",
      primary_hospital_id: h.id,
    },
  });
  fixtures.push(["doctors", d.id]);
  assert.equal(d.is_active, false);
  const t = await action(admin, {
    kind: "treatments",
    action: "create",
    changes: {
      name: tag + " Procedure",
      specialty: "Test",
      description: "Synthetic procedure fixture.",
    },
  });
  fixtures.push(["treatment_directory", t.id]);
  const tShown = await action(admin, {
    kind: "treatments",
    action: "visibility",
    id: t.id,
    version: t.catalogue_version,
    isActive: true,
  });
  r = await fetch(base + "/treatments/" + t.slug);
  assert.equal(r.status, 200);
  await action(admin, {
    kind: "treatments",
    action: "delete",
    id: t.id,
    version: tShown.catalogue_version,
    confirmName: t.name,
  });
  r = await fetch(base + "/treatments/" + t.slug);
  assert.equal(r.status, 404);
  const price = await action(admin, {
    kind: "prices",
    action: "create",
    changes: {
      hospital_id: h.id,
      treatment_name: tag + " Treatment",
      specialty_name: "Test",
      min_cost_usd: 100,
      max_cost_usd: 200,
      source_url: "https://example.com/verified-fixture-price",
    },
  });
  fixtures.push(["cost_estimates", price.id]);
  assert.equal(price.is_active, false);
  await action(
    admin,
    {
      kind: "prices",
      action: "update",
      id: price.id,
      version: price.catalogue_version,
      changes: { max_cost_usd: 10 },
    },
    400,
  );
  await action(admin, {
    kind: "hospitals",
    action: "delete",
    id: h.id,
    version: hidden.catalogue_version,
    confirmName: h.name,
  });
  const retained = await db
    .from("hospitals")
    .select("id,deleted_at")
    .eq("id", h.id)
    .single();
  assert.ok(retained.data.deleted_at);
  console.log(
    "PASS specialists, admin-managed treatment publication/removal, valid hospital price range and retained history after removal",
  );
  for (const code of ["fr", "ar", "hi", "ru"]) {
    r = await fetch(base + "/", {
      headers: { Cookie: `medbridge_language=${code}` },
    });
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes(`lang="${code}"`));
    assert.ok(html.includes(`dir="${code === "ar" ? "rtl" : "ltr"}"`));
    const messages = JSON.parse(
      fs.readFileSync(`public/locales/${code}.json`, "utf8"),
    );
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.ok(
      visible.includes(messages["Good care starts"]),
      code + " visible heading is translated, not just the language attribute",
    );
  }
  console.log(
    "PASS persisted language selection and Arabic RTL server rendering",
  );
} finally {
  for (const [table, id] of fixtures.reverse()) {
    const r = await db.from(table).delete().eq("id", id);
    if (r.error)
      console.error("Fixture cleanup failed:", table, r.error.message);
    await db.from("audit_logs").delete().eq("entity_id", id);
  }
  console.log("Removed synthetic catalogue fixtures.");
}
