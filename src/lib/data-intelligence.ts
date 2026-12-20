export type HospitalQualityRow = {
  id: string;
  name: string;
  city?: string | null;
  accreditations?: string[] | null;
  source_url?: string | null;
  retrieved_at?: string | null;
  verification?: string | null;
};

export type DoctorQualityRow = {
  id: string;
  full_name: string;
  specialty?: string | null;
  city?: string | null;
  primary_hospital_id?: string | null;
  teleconsult_fee_usd?: number | null;
  source_url?: string | null;
  retrieved_at?: string | null;
};

const normName = (s: string) =>
  String(s || "")
    .toLowerCase()
    .replace(/\b(hospital|hospitals|medical|centre|center|institute|clinic|healthcare|pvt|ltd|the)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function isStaleTimestamp(iso: string | null | undefined, todayIso: string, maxDays = 180) {
  if (!iso) return true;
  const ms = Date.parse(iso);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(ms) || !Number.isFinite(todayMs)) return true;
  return (todayMs - ms) / 86400000 > maxDays;
}

export function detectDuplicateHospitals(hospitals: HospitalQualityRow[]) {
  const buckets = new Map<string, HospitalQualityRow[]>();
  for (const h of hospitals) {
    const key = `${normName(h.name)}|${String(h.city || "").toLowerCase().trim()}`;
    if (!key.startsWith("|") && normName(h.name).length >= 3) {
      const list = buckets.get(key) || [];
      list.push(h);
      buckets.set(key, list);
    }
  }
  return [...buckets.values()].filter((group) => group.length > 1);
}

export function computeDataIntelligence(input: {
  hospitals: HospitalQualityRow[];
  doctors: DoctorQualityRow[];
  candidates: { status?: string | null }[];
  todayIso: string;
}) {
  const { hospitals, doctors, candidates, todayIso } = input;
  const cities = new Set(
    hospitals.map((h) => String(h.city || "").trim().toLowerCase()).filter(Boolean),
  );
  const candidateCounts = { pending: 0, published: 0, duplicate: 0, rejected: 0 };
  for (const c of candidates) {
    const s = String(c.status || "");
    if (s in candidateCounts) {
      candidateCounts[s as keyof typeof candidateCounts]++;
    }
  }
  const duplicateGroups = detectDuplicateHospitals(hospitals);
  return {
    totalHospitals: hospitals.length,
    citiesCovered: cities.size,
    hospitalsMissingAccreditation: hospitals.filter((h) => !h.accreditations?.length).length,
    hospitalsMissingSource: hospitals.filter((h) => !h.source_url?.trim()).length,
    hospitalsStale: hospitals.filter((h) => isStaleTimestamp(h.retrieved_at, todayIso)).length,
    totalDoctors: doctors.length,
    doctorsMissingAffiliation: doctors.filter((d) => !d.primary_hospital_id).length,
    doctorsMissingFee: doctors.filter((d) => d.teleconsult_fee_usd == null || d.teleconsult_fee_usd <= 0).length,
    doctorsMissingSource: doctors.filter((d) => !d.source_url?.trim()).length,
    duplicateGroups,
    candidateCounts,
  };
}
