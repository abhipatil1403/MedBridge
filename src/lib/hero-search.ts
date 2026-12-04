export type SearchSuggestion = {
  label: string;
  kind: "Treatment" | "Specialty";
  href?: string;
};
export function catalogueSuggestions(
  rows: {
    treatment_name?: string | null;
    specialty_name?: string | null;
    slug?: string;
  }[],
): SearchSuggestion[] {
  const seen = new Set<string>();
  const options: SearchSuggestion[] = [];
  for (const row of rows)
    for (const [label, kind] of [
      [row.treatment_name, "Treatment"],
      [row.specialty_name, "Specialty"],
    ] as const) {
      const clean = label?.trim();
      if (!clean) continue;
      const href =
        kind === "Treatment" && row.slug && /^[a-z0-9-]+$/.test(row.slug)
          ? `/treatments/${row.slug}`
          : undefined;
      if (seen.has(clean.toLowerCase())) {
        if (href) {
          const existing = options.find(
            (o) => o.label.toLowerCase() === clean.toLowerCase(),
          );
          if (existing) existing.href = href;
        }
        continue;
      }
      seen.add(clean.toLowerCase());
      options.push({ label: clean, kind, ...(href ? { href } : {}) });
    }
  return options.sort((a, b) => a.label.localeCompare(b.label));
}

/** Resolve recognised catalogue names and cities without inventing medical intent. */
export function heroDestination(
  text: string,
  selectedCity: string,
  options: SearchSuggestion[],
  t: (text: string) => string = (text) => text,
) {
  const normalise = (value: string) =>
    value
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const query = ` ${normalise(text)} `;
  let city = selectedCity;
  const cities: [string, string[]][] = [
    ["Delhi", ["New Delhi", "Delhi"]],
    ["Gurgaon", ["Gurgaon", "Gurugram"]],
    ["Mumbai", ["Mumbai"]],
    ["Chennai", ["Chennai"]],
    ["Bangalore", ["Bangalore", "Bengaluru"]],
    ["Hyderabad", ["Hyderabad"]],
  ];
  let cityName = "";
  for (const [canonical, aliases] of cities) {
    const matched = [...aliases, t(canonical)].find((alias) =>
      query.includes(` ${normalise(alias)} `),
    );
    if (matched) {
      cityName = matched;
      if (!city) city = canonical;
      break;
    }
  }
  const match = [...options]
    .sort((a, b) => b.label.length - a.label.length)
    .find((option) =>
      [option.label, t(option.label)].some((label) =>
        query.includes(` ${normalise(label)} `),
      ),
    );
  if (
    match?.kind === "Treatment" &&
    match.href &&
    /^\/treatments\/[a-z0-9-]+$/.test(match.href)
  )
    return match.href;
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (match?.kind === "Specialty") {
    params.set("specialty", match.label);
    return `/doctors?${params}`;
  }
  let term = match?.label || text.trim();
  if (!match) {
    const specialistSearch = /\b(dr\.?|doctor|specialist)\b/i.test(term);
    if (cityName)
      term = term
        .replace(
          new RegExp(cityName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
          "",
        )
        .replace(/\b(in|near)\s*[.,?!]*$/i, "");
    term = term
      .replace(/^(?:please\s+)?(?:find(?:\s+me)?|show\s+me)\s+/i, "")
      .replace(/\s*\bplease[.,?!]*$/i, "")
      .replace(/[.,?!]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (cityName) term = term.replace(/\s*\b(in|near)$/i, "").trim();
    if (specialistSearch) {
      term = term
        .replace(/^(?:a\s+|an\s+|the\s+)?(?:dr|doctor|specialist)\s*/i, "")
        .trim();
      if (term) params.set("search", term);
      return "/doctors" + (params.size ? `?${params}` : "");
    }
    if (/^(?:(?:a|an|the)\s+)?hospitals?$/i.test(term)) term = "";
  }
  if (term) params.set("search", term);
  return "/hospitals" + (params.size ? `?${params}` : "");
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
