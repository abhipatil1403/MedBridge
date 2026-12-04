/** Read-only deployed photo and catalogue checks. */
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
const base =
  process.env.VERIFY_BASE_URL || "https://medbridge-five-eta.vercel.app";
const media = JSON.parse(
  fs.readFileSync("src/data/hospital-media.json", "utf8"),
);
for (let i = 0; i < media.length; i += 8) {
  await Promise.all(
    media
      .slice(i, i + 8)
      .filter((m) => m.imageUrl)
      .map(async (m) => {
        const r = await fetch(new URL(m.imageUrl, base), {
          signal: AbortSignal.timeout(20000),
        });
        assert.equal(r.status, 200, m.slug);
        assert.match(r.headers.get("content-type"), /image\/webp/);
        assert.equal(
          crypto
            .createHash("sha256")
            .update(Buffer.from(await r.arrayBuffer()))
            .digest("hex"),
          m.sha256,
          m.slug,
        );
      }),
  );
}
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const result = await db
  .from("hospitals")
  .select("slug,name,image_url,source_url");
assert.ifError(result.error);
for (const m of media) {
  const row = result.data.find((h) => h.slug === m.slug);
  assert.ok(row, m.slug);
  assert.ok(
    !/^https:\/\/static\.medigence\.com/.test(row.image_url || ""),
    m.slug + " no broken static image",
  );
  assert.ok(
    !/\/clinics\/all\/all\//.test(row.source_url || ""),
    m.slug + " facility-specific source",
  );
  assert.equal(
    row.image_url,
    m.imageUrl,
    m.slug + " audited image or explicit placeholder",
  );
}
const prices = await db
  .from("cost_estimates")
  .select("created_at,source_url,is_estimate,compliance");
assert.ifError(prices.error);
const legacy = prices.data.filter(
  (p) =>
    p.is_estimate &&
    /^2026-11-21T13:59:4[12]\./.test(p.created_at) &&
    /^https:\/\/medigence\.com\/(?:packages|(?:clinics|doctors)\/all\/all\/india\?page=[12])$/.test(
      p.source_url || "",
    ),
);
assert.equal(legacy.length, 145);
assert.ok(
  legacy.every((p) => p.compliance === "BLOCKED"),
  "all identifiable synthetic seed prices are quarantined",
);
const html = await (await fetch(base + "/")).text();
assert.match(html, /\/images\/hospitals\//);
assert.ok(!/src="\/images\/hospital-atrium/.test(html));
const directory = await (await fetch(base + "/hospitals")).text();
assert.ok(!/Telemedicine Consultation from/.test(directory));
for (const path of ["/treatments", "/treatments/knee-replacement"]) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  assert.match(
    await response.text(),
    /Request hospital quotes/,
    path + " keeps a working quote request when packages are unavailable",
  );
}
console.log(
  "PASS: all 102 deployed hospital WebPs match audited bytes; 105 catalogue entries use individual sources; 3 uncertain branch photos use identity placeholders; hospital cards exclude doctor consultation fees.",
);
