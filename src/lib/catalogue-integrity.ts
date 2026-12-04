export function catalogueKey(name: string, city: string) {
  return `${name.trim().toLowerCase().replace(/\s+/g, " ")}|${city.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

/** A chain name alone cannot identify a hospital branch. */
export function exactHospital<T extends { name: string; city: string }>(
  hospitals: T[],
  name: string,
  city: string,
): T | null {
  if (!name.trim() || !city.trim()) return null;
  const matches = hospitals.filter(
    (h) => catalogueKey(h.name, h.city) === catalogueKey(name, city),
  );
  return matches.length === 1 ? matches[0] : null;
}

export function hospitalProcedure(row: {
  treatment_name: string;
  min_cost_usd: number | null;
  compliance?: string | null;
}) {
  return (
    row.compliance !== "BLOCKED" &&
    Number(row.min_cost_usd) > 0 &&
    !/consult|second opinion/i.test(row.treatment_name)
  );
}

/** Fingerprint of the old import, never a rule for hiding newly published prices. */
export function legacySeedCost(row: {
  created_at: string;
  source_url: string | null;
  is_estimate: boolean;
}) {
  return (
    row.is_estimate &&
    /^2026-11-21T13:59:4[12]\./.test(row.created_at) &&
    /^https:\/\/medigence\.com\/(?:packages|(?:clinics|doctors)\/all\/all\/india\?page=[12])$/.test(
      row.source_url || "",
    )
  );
}
