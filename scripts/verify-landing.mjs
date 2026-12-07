/** Read-only landing-page, image and catalogue destination checks. */
import assert from "node:assert/strict";
const base = process.env.VERIFY_BASE_URL || "http://localhost:3100";
async function page(path) {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(90000),
  });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.ok(
    !html.includes('"digest":'),
    path + " has no server render failure",
  );
  return html;
}
const html = await page("/");
for (const id of [
  "care-plans",
  "patient-stories",
  "second-opinion",
  "destinations",
  "online-consultations",
  "hospital-network",
  "procedures",
  "arrival-heading",
  "questions-heading",
]) {
  assert.ok(html.includes(`id="${id}"`), id + " is rendered");
}
assert.match(html, /hero-consultation\.webp/);
assert.match(html, /arrival-care-support\.webp/);
assert.match(html, /Lifetime recovery/);
assert.match(html, /not verified patient testimonials/);
assert.ok(
  (html.match(/class="specialist-card"/g) || []).length >= 3,
  "real specialists are loaded",
);
const tags = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
const links = tags
  .filter((tag) =>
    /class="landing-destination-card"|data-procedure-link/.test(tag),
  )
  .map((tag) => tag.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&"))
  .filter(Boolean);
assert.equal(
  new Set(links).size,
  14,
  "six city links and eight procedure links",
);
for (let i = 0; i < links.length; i += 4) {
  const results = await Promise.allSettled(links.slice(i, i + 4).map(page));
  for (const result of results) {
    if (result.status === "rejected") throw result.reason;
  }
}
for (const image of ["hero-consultation.webp", "arrival-care-support.webp"]) {
  const response = await fetch(base + "/images/" + image);
  assert.equal(response.status, 200, image);
  assert.match(response.headers.get("content-type"), /image\/webp/);
  assert.ok((await response.arrayBuffer()).byteLength > 1000);
}
await Promise.all([page("/second-opinion"), page("/video-consult")]);
console.log(
  "PASS expanded landing page, genuine catalogue, illustrative story labels, 14 working destinations/procedures, consultation routes and both supplied WebP images",
);
