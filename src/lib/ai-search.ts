/** Match clinical vocabulary against published catalogue evidence, never generated prices. */
const families: [RegExp, string][] = [
  [/cardiac|cardio\w*|heart|cabg|coronary|bypass/i, "cardiac"],
  [/orthop\w*|knee|hip|joint|arthroplast\w*/i, "orthopedics"],
  [/oncol\w*|cancer|tumou?r/i, "oncology"],
  [/neuro\w*|brain|spine|spinal/i, "neurology"],
  [/fertil\w*|ivf|reproduct\w*/i, "fertility"],
  [/kidney|renal|nephro\w*/i, "kidney"],
  [/liver|hepato\w*/i, "liver"],
];
const filler = new Set(
  "a an the in of for to and or me my please find show search hospital hospitals specialist specialists doctor doctors treatment treatments procedure procedures accredited accreditation certified jci nabh nabl options replacement surgery surgeon surgeons care best top available with under budget cost costs price prices india indian".split(
    " ",
  ),
);
export function searchWords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !filler.has(w) && !/^\d+$/.test(w));
}
export function catalogueScore(query: string, evidence: string) {
  if (!query.trim()) return 1;
  const hay = evidence.toLowerCase();
  const words = searchWords(query);
  const exact = words.filter((w) => hay.includes(w)).length;
  const requested = families.filter(([pattern]) => pattern.test(query));
  const family = families
    .filter(([pattern]) => pattern.test(query))
    .some(([pattern]) => pattern.test(hay));
  if (requested.length && !family) return 0;
  return exact * 2 + (family ? 1 : 0) || (!words.length ? 1 : 0);
}
const normalCity = (text: string) =>
  text
    .toLowerCase()
    .replace(/gurugram/g, "gurgaon")
    .replace(/bengaluru/g, "bangalore")
    .replace(/new delhi|delhi ncr/g, "delhi")
    .replace(/[^\p{L}\p{N}]/gu, "");
export function requestedCity(value: string, request: string) {
  return value && normalCity(request).includes(normalCity(value)) ? value : "";
}
export function requestedAccreditation(request: string) {
  const explicit = request.match(/\b(JCI|NABH|NABL)\b/i)?.[1];
  return (
    explicit?.toUpperCase() ||
    (/accredit|certified/i.test(request) ? "ANY" : "")
  );
}
export function requestedCountries(request: string) {
  const names: [RegExp, string][] = [
    [/\bindia\b/i, "India"],
    [/\b(us|usa|u\.s\.|united states|america)\b/i, "United States"],
    [/\b(uae|emirates|dubai|abu dhabi)\b/i, "United Arab Emirates"],
    [/\b(uk|britain|united kingdom)\b/i, "United Kingdom"],
    [/\bsingapore\b/i, "Singapore"],
    [/\bthailand\b/i, "Thailand"],
    [/\b(turkey|türkiye)\b/i, "Turkey"],
  ];
  return names
    .filter(([pattern]) => pattern.test(request))
    .map(([, name]) => name);
}
export function readIntent(message: string) {
  if (
    /\b(create|start|submit|request|accept|delete)\b|\b(don't|do not)\b/i.test(
      message,
    )
  )
    return null;
  if (/\b(my|our)\s+(?:care\s+)?cases\b/i.test(message)) return "list_my_cases";
  if (
    /\b(my|our)\b.{0,20}\b(appointments?|consultations?|meetings?)\b/i.test(
      message,
    )
  )
    return "list_my_appointments";
  if (/\b(go|open|take me|navigate)\b/i.test(message)) return null;
  if (
    /\b(cost|costs|price|prices|budget)\b/i.test(message) &&
    families.some(([p]) => p.test(message))
  )
    return "compare_costs";
  if (/\bhospitals?\b/i.test(message)) return "search_hospitals";
  if (/\b(specialists?|doctors?)\b/i.test(message)) return "search_specialists";
  if (
    /\b(treatments?|procedures?)\b/i.test(message) ||
    families.some(([p]) => p.test(message))
  )
    return "search_treatments";
  return null;
}

export function cityFromRequest(request: string) {
  const cities: [RegExp, string][] = [
    [/\b(new delhi|delhi ncr|delhi)\b/i, "Delhi"],
    [/\b(gurgaon|gurugram)\b/i, "Gurgaon"],
    [/\b(bangalore|bengaluru)\b/i, "Bangalore"],
    ...[
      "Mumbai",
      "Chennai",
      "Hyderabad",
      "Ahmedabad",
      "Chandigarh",
      "Noida",
      "Ghaziabad",
      "Faridabad",
      "Kolkata",
      "Pune",
      "Kochi",
    ].map(
      (city) =>
        [new RegExp("\\b" + city + "\\b", "i"), city] as [RegExp, string],
    ),
  ];
  return cities.find(([pattern]) => pattern.test(request))?.[1] || "";
}
export function benchmarkId(request: string) {
  const aliases: [RegExp, string][] = [
    [/\bcabg\b|(?:coronary|heart|cardiac).*bypass/i, "cabg"],
    [/\bknee\b/i, "knee"],
    [/brain.*tumou?r|craniotomy|^brain$/i, "brain"],
    [/liver.*transplant|^liver$/i, "liver"],
    [/spinal? fusion|tlif|^spine$/i, "spine"],
    [/\b(ivf|icsi)\b/i, "ivf"],
  ];
  return aliases.find(([pattern]) => pattern.test(request))?.[1];
}

/** An explicit spending limit, rather than a number guessed by the language model. */
export function requestedBudget(request: string, currency = "USD") {
  const match = request.match(
    /(?:under|below|less than|up to|maximum|max|budget(?: of)?|within)\s*(?:(USD|AED|SAR|GBP|EUR|INR|BDT|KES|NGN|RUB)\s*)?([$€₹£]?)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k\b)?(?:\s*(USD|AED|SAR|GBP|EUR|INR|BDT|KES|NGN|RUB))?/i,
  );
  if (!match) return null;
  const amount = Number(match[3].replace(/,/g, "")) * (match[4] ? 1000 : 1);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    amount,
    currency: (
      match[1] ||
      match[5] ||
      (
        { $: "USD", "€": "EUR", "₹": "INR", "£": "GBP" } as Record<
          string,
          string
        >
      )[match[2]] ||
      currency
    ).toUpperCase(),
  };
}
