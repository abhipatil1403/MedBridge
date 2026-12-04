export type SearchSuggestion = {
  label: string;
  kind: "Treatment" | "Specialty";
};
export function catalogueSuggestions(
  rows: { treatment_name?: string | null; specialty_name?: string | null }[],
): SearchSuggestion[] {
  const seen = new Set<string>();
  const options: SearchSuggestion[] = [];
  for (const row of rows)
    for (const [label, kind] of [
      [row.treatment_name, "Treatment"],
      [row.specialty_name, "Specialty"],
    ] as const) {
      const clean = label?.trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      options.push({ label: clean, kind });
    }
  return options.sort((a, b) => a.label.localeCompare(b.label));
}
export function matchingSuggestions(
  options: SearchSuggestion[],
  search: string,
) {
  const query = search.trim().toLowerCase();
  if (!query) {
    const popular =
      /knee replacement|coronary artery bypass|cardiology|oncology|ivf|hip replacement/i;
    return [
      ...options.filter((o) => popular.test(o.label)),
      ...options.filter((o) => !popular.test(o.label)),
    ].slice(0, 6);
  }
  return options
    .filter((o) => o.label.toLowerCase().includes(query))
    .sort(
      (a, b) =>
        Number(b.label.toLowerCase().startsWith(query)) -
        Number(a.label.toLowerCase().startsWith(query)),
    )
    .slice(0, 6);
}
