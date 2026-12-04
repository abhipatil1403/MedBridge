import React from "react";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { providerPhoto } from "../src/lib/catalogue-media";
import {
  exactHospital,
  hospitalProcedure,
  legacySeedCost,
} from "../src/lib/catalogue-integrity";
import { SmartMedicalImage } from "../src/components/smart-image";
import media from "../src/data/hospital-media.json";

Object.assign(globalThis, { React });

test("hospital branches require an exact unambiguous name and city", () => {
  const hospitals = [
    { id: "a", name: "Fortis Hospital", city: "Noida" },
    { id: "b", name: "Fortis Hospital", city: "Bangalore" },
  ];
  assert.equal(
    exactHospital(hospitals, " Fortis Hospital ", " noida ")?.id,
    "a",
  );
  assert.equal(exactHospital(hospitals, "Fortis", "Noida"), null);
  assert.equal(exactHospital(hospitals, "Fortis Hospital", "Delhi"), null);
  assert.equal(
    exactHospital([...hospitals, hospitals[0]], "Fortis Hospital", "Noida"),
    null,
  );
});
test("hospital package cards cannot inherit doctor consultation fees or blocked prices", () => {
  const row = {
    treatment_name: "Knee replacement",
    min_cost_usd: 5000,
    compliance: "CLEAN",
  };
  assert.ok(hospitalProcedure(row));
  for (const treatment_name of [
    "Telemedicine Consultation",
    "Online Video Consultation",
    "Written second opinion",
  ])
    assert.ok(!hospitalProcedure({ ...row, treatment_name }));
  assert.ok(!hospitalProcedure({ ...row, compliance: "BLOCKED" }));
  assert.ok(!hospitalProcedure({ ...row, min_cost_usd: null }));
});
test("cleanup identifies the dated synthetic seed and preserves later hospital prices", () => {
  const row = {
    created_at: "2026-11-21T13:59:42.072971+00:00",
    source_url: "https://medigence.com/packages",
    is_estimate: true,
  };
  assert.ok(legacySeedCost(row));
  assert.ok(
    legacySeedCost({
      ...row,
      source_url: "https://medigence.com/doctors/all/all/india?page=2",
    }),
  );
  assert.ok(
    !legacySeedCost({ ...row, created_at: "2026-12-04T13:59:42.072971+00:00" }),
  );
  assert.ok(
    !legacySeedCost({ ...row, source_url: "https://hospital.example/pricing" }),
  );
  assert.ok(!legacySeedCost({ ...row, is_estimate: false }));
});
test("named providers never use generic stock photos and broken photos remain identifiable", () => {
  assert.equal(
    providerPhoto("https://images.unsplash.com/photo-123", "hospital"),
    null,
  );
  assert.equal(providerPhoto("/images/hospital-atrium.webp", "hospital"), null);
  assert.equal(providerPhoto("javascript:alert(1)", "hospital"), null);
  assert.equal(
    providerPhoto(
      "https://static.medigence.com/uploads/doctor/images/portrait.jpg",
      "doctor",
    ),
    "https://medigence.com/uploads/doctor/images/portrait.jpg",
  );
  assert.equal(
    providerPhoto("/images/hospitals/blk-max.webp", "hospital"),
    "/images/hospitals/blk-max.webp",
  );
  const html = renderToStaticMarkup(
    <SmartMedicalImage
      src="/images/hospital-atrium.webp"
      alt="Actual clinic name"
      entityType="hospital"
    />,
  );
  assert.match(html, /Actual clinic name/);
  assert.match(html, /Photo unavailable/);
  assert.ok(!html.includes("<img"));
});
test("every published hospital photo matches its provenance manifest and is unique", () => {
  assert.equal(media.length, 105);
  assert.equal(new Set(media.map((m) => m.slug)).size, 105);
  const photos = media.filter((m) => m.imageUrl);
  assert.equal(photos.length, 102);
  assert.equal(new Set(photos.map((m) => m.sha256)).size, photos.length);
  for (const row of photos) {
    assert.match(row.imageUrl!, /^\/images\/hospitals\/[a-z0-9-]+\.webp$/);
    const bytes = fs.readFileSync("public" + row.imageUrl);
    assert.equal(
      crypto.createHash("sha256").update(bytes).digest("hex"),
      row.sha256,
      row.slug,
    );
    assert.match(
      row.sourceUrl,
      /^https:\/\/(?:medigence\.com\/hospital\/|www\.hexahealth\.com\/gurgaon\/hospital\/)/,
    );
  }
  assert.ok(
    media
      .filter((m) => !m.imageUrl)
      .every((m) => /could not be confirmed/.test(m.note || "")),
  );
});
