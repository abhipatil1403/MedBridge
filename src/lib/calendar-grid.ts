export type CalendarAppointment = {
  id: string;
  starts_at?: string | null;
  confirmed_slot?: string | null;
  preferred_slot?: string | null;
  duration_minutes?: number | null;
  status: string;
  workflow_state?: string | null;
  payment_status?: string | null;
  consult_type?: string | null;
  patient?: { full_name?: string | null; timezone?: string | null } | null;
  doctor?: { full_name?: string | null } | null;
  hospital?: { name?: string | null } | null;
  case?: { case_number?: string | null } | null;
  patient_questions?: string | null;
  doctor_summary_notes?: string | null;
  fee_usd?: number | null;
  [key: string]: any;
};

export function safeZone(zone?: string | null) {
  if (!zone) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    return "UTC";
  }
}

export function dateKeyInZone(value: string | Date, timeZone = "UTC"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (!Number.isFinite(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value || "1970";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

export function timeMinutesInZone(value: string, timeZone = "UTC"): number {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 0;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeZone(timeZone),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hh = Number(parts.find((p) => p.type === "hour")?.value || 0) % 24;
  const mm = Number(parts.find((p) => p.type === "minute")?.value || 0);
  return hh * 60 + mm;
}

export function formatTimeInZone(value: string, timeZone = "UTC"): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    timeZone: safeZone(timeZone),
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function addDaysKey(key: string, days: number): string {
  const dt = parseDateKey(key);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function weekDaysFromKey(anchorKey: string): string[] {
  const dt = parseDateKey(anchorKey);
  const dow = (dt.getUTCDay() + 6) % 7; // Monday = 0
  const monday = addDaysKey(anchorKey, -dow);
  return Array.from({ length: 7 }, (_, i) => addDaysKey(monday, i));
}

export function monthGridFromKey(anchorKey: string): { key: string; day: number; inMonth: boolean }[] {
  const dt = parseDateKey(anchorKey);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  const startDow = (first.getUTCDay() + 6) % 7; // Monday = 0
  const gridStart = new Date(Date.UTC(year, month, 1 - startDow));
  const cells: { key: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cell = new Date(gridStart.getTime() + i * 86400000);
    cells.push({
      key: cell.toISOString().slice(0, 10),
      day: cell.getUTCDate(),
      inMonth: cell.getUTCMonth() === month,
    });
  }
  return cells;
}

export function groupAppointmentsByDay<T extends CalendarAppointment>(
  appointments: T[],
  timeZone = "UTC",
) {
  const byDay: Record<string, T[]> = {};
  const unscheduled: T[] = [];
  for (const appt of appointments) {
    const when = appt.starts_at || appt.confirmed_slot || null;
    if (!when || !Number.isFinite(Date.parse(when))) {
      unscheduled.push(appt);
      continue;
    }
    const key = dateKeyInZone(when, timeZone);
    if (!byDay[key]) byDay[key] = [];
    byDay[key].push(appt);
  }
  for (const list of Object.values(byDay)) {
    list.sort((a, b) =>
      String(a.starts_at || a.confirmed_slot || "").localeCompare(
        String(b.starts_at || b.confirmed_slot || ""),
      ),
    );
  }
  return { byDay, unscheduled };
}
