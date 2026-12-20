export type RehabSummary = {
  count: number;
  latestPain: number | null;
  latestMobility: number | null;
  avgPain: number | null;
  avgMobility: number | null;
  overdue: boolean;
};

export function parseAssessmentScores(label: string): [number, number] | null {
  const match = String(label || "").trim().match(/^(10|[0-9])\/(10|[0-9])$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2])];
}

export function summarizeRehabProgramme(
  assessments: { label: string; due?: string | null }[],
  reviewDate: string | null | undefined,
  state: string,
  todayIso: string,
): RehabSummary {
  const parsed = assessments
    .map((a) => ({ scores: parseAssessmentScores(a.label), due: a.due || "" }))
    .filter((entry): entry is { scores: [number, number]; due: string } => !!entry.scores)
    .sort((a, b) => b.due.localeCompare(a.due));

  const count = parsed.length;
  const overdue = Boolean(state === "active" && reviewDate && reviewDate < todayIso);
  if (!count) {
    return {
      count: 0,
      latestPain: null,
      latestMobility: null,
      avgPain: null,
      avgMobility: null,
      overdue,
    };
  }
  const painSum = parsed.reduce((sum, item) => sum + item.scores[0], 0);
  const mobilitySum = parsed.reduce((sum, item) => sum + item.scores[1], 0);
  return {
    count,
    latestPain: parsed[0].scores[0],
    latestMobility: parsed[0].scores[1],
    avgPain: Math.round((painSum / count) * 10) / 10,
    avgMobility: Math.round((mobilitySum / count) * 10) / 10,
    overdue,
  };
}

export type VehicleExpiryStatus = "expired" | "expiring_soon" | "valid" | "unknown";

export function vehicleExpiryStatus(
  dueIso: string | null | undefined,
  todayIso: string,
  warnDays = 30,
): { status: VehicleExpiryStatus; daysRemaining: number | null } {
  if (!dueIso || !/^\d{4}-\d{2}-\d{2}$/.test(dueIso)) {
    return { status: "unknown", daysRemaining: null };
  }
  const dueMs = Date.parse(`${dueIso}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(dueMs) || !Number.isFinite(todayMs)) {
    return { status: "unknown", daysRemaining: null };
  }
  const daysRemaining = Math.round((dueMs - todayMs) / 86400000);
  if (daysRemaining < 0) return { status: "expired", daysRemaining };
  if (daysRemaining <= warnDays) return { status: "expiring_soon", daysRemaining };
  return { status: "valid", daysRemaining };
}

export function parseSettlementNote(note: string) {
  const match = String(note || "").match(
    /^Gross\s+([A-Z]{3})\s+([0-9]+(?:\.[0-9]+)?)\s*·\s*Fee\s+([0-9]+(?:\.[0-9]+)?)\s*·\s*Net\s+([0-9]+(?:\.[0-9]+)?)$/,
  );
  if (!match) return null;
  return {
    currency: match[1],
    gross: match[2],
    fee: match[3],
    net: match[4],
  };
}

export function extractGuideSources(note: string): string[] {
  const matches = String(note || "").match(/https:\/\/[^\s)<>"']+/gi) || [];
  const valid: string[] = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;:]+$/, "");
    try {
      const url = new URL(cleaned);
      if (url.protocol === "https:" && !valid.includes(url.href)) {
        valid.push(url.href);
      }
    } catch {
      // Ignore malformed URLs in free text.
    }
  }
  return valid.slice(0, 5);
}

export function guideFreshnessLabel(decidedAt: string | null | undefined, todayIso: string) {
  if (!decidedAt) return { date: null, stale: false };
  const date = decidedAt.slice(0, 10);
  const reviewedMs = Date.parse(`${date}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(reviewedMs) || !Number.isFinite(todayMs)) {
    return { date, stale: false };
  }
  const ageDays = Math.floor((todayMs - reviewedMs) / 86400000);
  return { date, stale: ageDays > 180 };
}
