export const catalogueKinds = [
  "hospitals",
  "doctors",
  "treatments",
  "prices",
] as const;
export type CatalogueKind = (typeof catalogueKinds)[number];
export const catalogueTables = {
  hospitals: "hospitals",
  doctors: "doctors",
  treatments: "treatment_directory",
  prices: "cost_estimates",
} as const;
export function catalogueKind(value: unknown): value is CatalogueKind {
  return catalogueKinds.includes(value as CatalogueKind);
}
export const catalogueFields: Record<
  CatalogueKind,
  { key: string; label: string; type?: string; required?: boolean }[]
> = {
  hospitals: [
    { key: "name", label: "Hospital name", required: true },
    { key: "city", label: "City", required: true },
    { key: "country", label: "Country", required: true },
    { key: "summary", label: "Description", type: "textarea" },
    { key: "bed_count", label: "Beds", type: "number" },
    {
      key: "accreditations",
      label: "Accreditations (comma separated)",
      type: "list",
    },
    { key: "image_url", label: "Photo URL", type: "url" },
    { key: "source_url", label: "Source URL", type: "url" },
  ],
  doctors: [
    { key: "full_name", label: "Specialist name", required: true },
    { key: "specialty", label: "Specialty", required: true },
    { key: "city", label: "City", required: true },
    { key: "country", label: "Country", required: true },
    { key: "qualifications", label: "Qualifications" },
    {
      key: "professional_summary",
      label: "Profile description",
      type: "textarea",
    },
    {
      key: "years_of_experience",
      label: "Years of experience",
      type: "number",
    },
    {
      key: "teleconsult_fee_usd",
      label: "Consultation fee (USD)",
      type: "number",
    },
    { key: "primary_hospital_id", label: "Hospital", type: "hospital" },
    { key: "hospital_affiliation_name", label: "Affiliation name" },
    {
      key: "languages_spoken",
      label: "Languages (comma separated)",
      type: "list",
    },
    { key: "image_url", label: "Photo URL", type: "url" },
    { key: "source_url", label: "Source URL", type: "url" },
  ],
  treatments: [
    { key: "name", label: "Procedure name", required: true },
    { key: "specialty", label: "Specialty", required: true },
    { key: "description", label: "Description", type: "textarea" },
  ],
  prices: [
    { key: "treatment_name", label: "Treatment name", required: true },
    { key: "specialty_name", label: "Specialty", required: true },
    { key: "hospital_id", label: "Hospital", type: "hospital", required: true },
    {
      key: "min_cost_usd",
      label: "Minimum estimate (USD)",
      type: "number",
      required: true,
    },
    {
      key: "max_cost_usd",
      label: "Maximum estimate (USD)",
      type: "number",
      required: true,
    },
    {
      key: "hospital_stay_days",
      label: "Hospital stay (days)",
      type: "number",
    },
    { key: "inclusions", label: "Inclusions (one per line)", type: "lines" },
    { key: "exclusions", label: "Exclusions (one per line)", type: "lines" },
    {
      key: "source_url",
      label: "Hospital price source URL",
      type: "url",
      required: true,
    },
  ],
};
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function validateCatalogueChanges(
  kind: CatalogueKind,
  input: Record<string, unknown>,
  creating = false,
) {
  const result: Record<string, unknown> = {};
  for (const field of catalogueFields[kind]) {
    if (!(field.key in input)) {
      if (creating && field.required)
        throw Error(`${field.label} is required.`);
      continue;
    }
    const value = input[field.key];
    if (field.type === "number") {
      if (value === "" || value == null) {
        if (field.required) throw Error(`${field.label} is required.`);
        result[field.key] = null;
        continue;
      }
      const n = Number(value);
      if (
        !Number.isFinite(n) ||
        n < 0 ||
        n > 100000000 ||
        (/[Yy]ears|Beds|days/.test(field.label) && !Number.isInteger(n))
      )
        throw Error(`Enter a valid ${field.label.toLowerCase()}.`);
      result[field.key] = n;
    } else if (field.type === "hospital") {
      if (!value && !field.required) result[field.key] = null;
      else if (typeof value !== "string" || !uuid.test(value))
        throw Error("Choose a hospital.");
      else result[field.key] = value;
    } else if (field.type === "list" || field.type === "lines") {
      if (typeof value !== "string" && !Array.isArray(value))
        throw Error(`Check ${field.label}.`);
      const parts = Array.isArray(value)
        ? value
        : String(value).split(field.type === "lines" ? "\n" : ",");
      if (
        parts.length > 100 ||
        parts.some((p) => typeof p !== "string" || p.length > 1000)
      )
        throw Error(`Check ${field.label}.`);
      result[field.key] = parts.map((p) => p.trim()).filter(Boolean);
    } else {
      if (typeof value !== "string" && value != null)
        throw Error(`Check ${field.label}.`);
      const text = String(value || "").trim();
      if (field.required && !text) throw Error(`${field.label} is required.`);
      if (text.length > (field.type === "textarea" ? 6000 : 1000))
        throw Error(`${field.label} is too long.`);
      if (field.type === "url" && text) {
        let url;
        try {
          url = new URL(text);
        } catch {
          if (
            field.key !== "image_url" ||
            !/^\/images\/[a-z0-9/_.-]+$/i.test(text)
          )
            throw Error(`Enter a valid ${field.label.toLowerCase()}.`);
        }
        if (url && url.protocol !== "https:") throw Error("Use an HTTPS URL.");
      }
      result[field.key] = text || null;
    }
  }
  return result;
}
export function catalogueName(row: Record<string, any>) {
  return row.name || row.full_name || row.treatment_name || "Untitled";
}
