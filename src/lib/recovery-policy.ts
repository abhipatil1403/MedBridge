export type LabValue = { metric: string; value: number; unit: string };
export function validateLabValues(value: unknown): LabValue[] {
  if (!Array.isArray(value) || value.length > 20)
    throw Error("Add no more than 20 measurements.");
  return value.map((row) => {
    if (
      !row ||
      typeof row.metric !== "string" ||
      !row.metric.trim() ||
      row.metric.length > 80 ||
      typeof row.unit !== "string" ||
      row.unit.length > 30 ||
      typeof row.value !== "number" ||
      !Number.isFinite(row.value) ||
      Math.abs(row.value) > 1e12
    )
      throw Error("Each measurement needs a name, numeric value and unit.");
    return {
      metric: row.metric.trim(),
      value: row.value,
      unit: row.unit.trim(),
    };
  });
}
/** A change flag for human review, never a normal range or clinical diagnosis. */
export function measurementChanges(previous: LabValue[], current: LabValue[]) {
  const key = (s: string) =>
    s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  return current.flatMap((now) => {
    const old = previous.find(
      (p) => key(p.metric) === key(now.metric) && key(p.unit) === key(now.unit),
    );
    if (!old || old.value === 0) return [];
    const delta = ((now.value - old.value) / Math.abs(old.value)) * 100;
    return Math.abs(delta) >= 20
      ? [
          `${now.metric}: ${old.value} → ${now.value} ${now.unit} (${delta > 0 ? "+" : ""}${Math.round(delta)}%).`,
        ]
      : [];
  });
}
