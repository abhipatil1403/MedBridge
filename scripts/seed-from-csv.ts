import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import media from "../src/data/hospital-media.json";
import { catalogueKey, exactHospital } from "../src/lib/catalogue-integrity";
import { providerPhoto } from "../src/lib/catalogue-media";

dotenv.config({ path: ".env.local" });
const apply = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw Error("Missing Supabase environment configuration");
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const read = (name: string): Record<string, string>[] =>
  parse(fs.readFileSync(`data/${name}.csv`, "utf8"), {
    columns: true,
    skip_empty_lines: true,
  });
const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
const number = (s: string) =>
  s && Number.isFinite(Number(s.replace(/[^\d.]/g, "")))
    ? Number(s.replace(/[^\d.]/g, ""))
    : null;
const list = (s: string) =>
  (s || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const profile = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};

async function main() {
  const [h, d] = await Promise.all([
    db.from("hospitals").select("id,name,city,slug"),
    db
      .from("doctors")
      .select("id,full_name,city,slug,hospital_affiliation_name"),
  ]);
  if (h.error || d.error) throw Error(h.error?.message || d.error?.message);
  const hospitals = h.data || [];
  const doctors = d.data || [];
  let newHospitals = 0,
    newDoctors = 0;
  for (const row of read("hospitals")) {
    if (!row.hospital_name?.trim() || !row.city?.trim()) continue;
    if (
      hospitals.some(
        (h) =>
          catalogueKey(h.name, h.city) ===
          catalogueKey(row.hospital_name, row.city),
      )
    )
      continue;
    const photo = media.find(
      (m) =>
        catalogueKey(m.name, m.city) ===
        catalogueKey(row.hospital_name, row.city),
    );
    const payload = {
      name: row.hospital_name.trim(),
      city: row.city.trim(),
      country: row.country || "India",
      slug: `${slug(row.hospital_name)}-${slug(row.city)}`,
      accreditations: list(row.accreditations),
      bed_count: number(row.bed_count),
      procedures_count: number(row.procedures_count),
      has_intl_patient_dept: false,
      summary: null,
      image_url: photo
        ? photo.imageUrl
        : providerPhoto(row.image_url, "hospital"),
      public_rating: number(row.public_rating),
      public_review_count: number(row.public_review_count),
      source_url: photo?.sourceUrl || profile(row.profile_url),
      source_tier: row.source_tier || "Tier 2",
      retrieved_at: row.retrieved_at || new Date().toISOString(),
      verification: "Unverified (scraped)",
      compliance: row.compliance_flag || "CLEAN",
      is_claimed: false,
      is_sponsored: false,
    };
    newHospitals++;
    if (apply) {
      const result = await db
        .from("hospitals")
        .insert(payload)
        .select("id,name,city,slug")
        .single();
      if (result.error) throw Error(result.error.message);
      hospitals.push(result.data);
    }
  }
  for (const row of read("doctors")) {
    if (!row.doctor_name?.trim() || !row.city?.trim()) continue;
    if (
      doctors.some(
        (d) =>
          catalogueKey(d.full_name, d.city) ===
            catalogueKey(row.doctor_name, row.city) &&
          (d.hospital_affiliation_name || "").trim().toLowerCase() ===
            (row.hospital_affiliation || "").trim().toLowerCase(),
      )
    )
      continue;
    const hospital = exactHospital(
      hospitals,
      row.hospital_affiliation || "",
      row.city,
    );
    const source = profile(row.profile_url);
    const suffix = source?.split("/").filter(Boolean).pop() || slug(row.city);
    const payload = {
      full_name: row.doctor_name.trim(),
      slug: `${slug(row.doctor_name)}-${slug(suffix)}`,
      specialty: row.specialty || "Specialist",
      sub_specialty: row.sub_specialty || null,
      qualifications: row.qualifications || "",
      years_of_experience: number(row.years_of_experience),
      hospital_affiliation_name: row.hospital_affiliation || null,
      primary_hospital_id: hospital?.id || null,
      city: row.city.trim(),
      country: row.country || "India",
      languages_spoken: list(row.languages_spoken),
      areas_of_expertise: list(row.areas_of_expertise),
      teleconsult_fee_usd: number(row.teleconsult_fee_usd),
      image_url: providerPhoto(row.image_url, "doctor"),
      source_url: source,
      source_tier: row.source_tier || "Tier 2",
      retrieved_at: row.retrieved_at || new Date().toISOString(),
      verification: "Unverified (scraped)",
      compliance: row.compliance_flag || "CLEAN",
      is_claimed: false,
      is_sponsored: false,
      public_rating: null,
      public_review_count: null,
    };
    newDoctors++;
    if (apply) {
      const result = await db
        .from("doctors")
        .insert(payload)
        .select("id,full_name,city,slug,hospital_affiliation_name")
        .single();
      if (result.error) throw Error(result.error.message);
      doctors.push(result.data);
    }
  }
  console.log(
    JSON.stringify(
      {
        mode: apply ? "applied" : "dry-run",
        newHospitals,
        newDoctors,
        preservedExistingRecords: true,
        consultationFees:
          "Remain on doctor profiles; never assigned as hospital packages",
        accounts: "Provision separately with npm run accounts:provision",
        prices:
          "Publish hospital-specific estimates through the provider portal",
      },
      null,
      2,
    ),
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
