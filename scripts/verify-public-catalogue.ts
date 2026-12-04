/** Read-only regression check: joined page reads must preserve catalogue visibility. */
import assert from "node:assert/strict";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  const { supabaseAdmin: db } = await import("../src/lib/supabase/admin");
  const { getPublicHospital, getPublicDoctor } = await import(
    "../src/lib/public-catalogue"
  );
  const [hospitals, doctors, costs] = await Promise.all([
    db
      .from("hospitals")
      .select("*")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    db
      .from("doctors")
      .select("*")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    db
      .from("cost_estimates")
      .select("*")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null),
  ]);
  for (const result of [hospitals, doctors, costs])
    assert.ifError(result.error);
  const hs = hospitals.data || [],
    ds = doctors.data || [],
    cs = costs.data || [];
  assert.ok(hs.length && ds.length, "Existing public catalogue is required");
  const hospitalSamples = [
    ...new Map(
      [
        ...hs.slice(0, 3),
        ...hs
          .filter((h) => ds.some((d) => d.primary_hospital_id === h.id))
          .slice(0, 3),
        ...hs.filter((h) => cs.some((c) => c.hospital_id === h.id)).slice(0, 2),
      ].map((h) => [h.id, h]),
    ).values(),
  ];
  const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();
  for (const h of hospitalSamples) {
    const result = await getPublicHospital(h.slug);
    assert.ifError(result.error);
    assert.equal(result.data?.id, h.id);
    assert.deepEqual(
      ids(result.data!.doctors),
      ids(ds.filter((d) => d.primary_hospital_id === h.id)),
      h.slug + " visible specialists",
    );
    assert.deepEqual(
      ids(result.data!.cost_estimates),
      ids(cs.filter((c) => c.hospital_id === h.id)),
      h.slug + " visible prices",
    );
  }
  const doctorSamples = [
    ...new Map(
      [
        ...ds.slice(0, 6),
        ...ds.filter((d) => !d.primary_hospital_id).slice(0, 1),
        ...ds
          .filter(
            (d) =>
              d.primary_hospital_id &&
              !hs.some((h) => h.id === d.primary_hospital_id),
          )
          .slice(0, 1),
      ].map((d) => [d.id, d]),
    ).values(),
  ];
  for (const d of doctorSamples) {
    const result = await getPublicDoctor(d.slug);
    assert.ifError(result.error);
    assert.equal(result.data?.id, d.id);
    assert.equal(
      result.data?.hospital?.id || null,
      hs.find((h) => h.id === d.primary_hospital_id)?.id || null,
      d.slug + " visible affiliation",
    );
  }
  console.log(
    `PASS joined catalogue reads preserve specialist, price and hospital visibility for ${hospitalSamples.length} hospitals and ${doctorSamples.length} specialists. No records modified.`,
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
