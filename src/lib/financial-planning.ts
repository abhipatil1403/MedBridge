export type BudgetCategoryItem = {
  id: string;
  label: string;
  min: number;
  expected: number;
  max: number;
};

export const DEFAULT_BUDGET_CATEGORIES: BudgetCategoryItem[] = [
  { id: "procedure", label: "Hospital procedure / package", min: 0, expected: 0, max: 0 },
  { id: "investigations", label: "Pre-op investigations & labs", min: 0, expected: 0, max: 0 },
  { id: "implants", label: "Implants & consumables", min: 0, expected: 0, max: 0 },
  { id: "stay", label: "Accommodation (patient & attendant)", min: 0, expected: 0, max: 0 },
  { id: "travel", label: "Flights & local transfers", min: 0, expected: 0, max: 0 },
  { id: "visa", label: "Medical visa & documentation fees", min: 0, expected: 0, max: 0 },
  { id: "rehab", label: "Physiotherapy / rehabilitation", min: 0, expected: 0, max: 0 },
  { id: "medication", label: "Discharge medications", min: 0, expected: 0, max: 0 },
];

const toCents = (n: number) => Math.max(0, Math.round((Number.isFinite(n) ? n : 0) * 100));
const fromCents = (c: number) => Math.round(c) / 100;

export function calculateScenarioBudget(items: BudgetCategoryItem[], contingencyPct: number) {
  const pct = Math.min(100, Math.max(0, Number.isFinite(contingencyPct) ? contingencyPct : 0));
  const minC = items.reduce((s, item) => s + toCents(item.min), 0);
  const expC = items.reduce((s, item) => s + toCents(item.expected), 0);
  const maxC = items.reduce((s, item) => s + toCents(item.max), 0);
  const contingencyC = Math.round((expC * pct) / 100);
  return {
    min: fromCents(minC),
    expected: fromCents(expC),
    max: fromCents(maxC),
    contingencyPct: pct,
    contingencyAmount: fromCents(contingencyC),
    expectedWithContingency: fromCents(expC + contingencyC),
  };
}

export type InstalmentRow = {
  index: number;
  label: string;
  dueDate: string | null;
  amount: number;
};

export function buildInstalmentSchedule(
  totalAmount: number,
  depositPct: number,
  instalmentCount: number,
  startDateIso?: string | null,
): InstalmentRow[] {
  const totalC = toCents(totalAmount);
  if (totalC <= 0) return [];
  const pct = Math.min(100, Math.max(0, Number.isFinite(depositPct) ? depositPct : 0));
  const count = Math.min(12, Math.max(0, Math.floor(Number.isFinite(instalmentCount) ? instalmentCount : 0)));
  const startMs =
    startDateIso && /^\d{4}-\d{2}-\d{2}$/.test(startDateIso)
      ? Date.parse(`${startDateIso}T00:00:00Z`)
      : null;
  const dateAt = (offsetDays: number) =>
    startMs !== null && Number.isFinite(startMs)
      ? new Date(startMs + offsetDays * 86400000).toISOString().slice(0, 10)
      : null;

  const depositC = Math.round((totalC * pct) / 100);
  const rows: InstalmentRow[] = [];
  if (depositC > 0 || count === 0) {
    rows.push({
      index: 1,
      label: depositC === totalC ? "Full payment" : `Deposit (${pct}%)`,
      dueDate: dateAt(0),
      amount: fromCents(depositC === 0 ? totalC : depositC),
    });
  }
  const remainingC = depositC === 0 && count === 0 ? 0 : totalC - depositC;
  if (remainingC > 0 && count > 0) {
    const baseC = Math.floor(remainingC / count);
    let distributed = 0;
    for (let i = 0; i < count; i++) {
      const isLast = i === count - 1;
      const amtC = isLast ? remainingC - distributed : baseC;
      distributed += amtC;
      rows.push({
        index: rows.length + 1,
        label: `Instalment ${i + 1} of ${count}`,
        dueDate: dateAt((i + 1) * 30),
        amount: fromCents(amtC),
      });
    }
  } else if (remainingC > 0) {
    rows.push({
      index: rows.length + 1,
      label: "Balance payment",
      dueDate: dateAt(30),
      amount: fromCents(remainingC),
    });
  }
  return rows;
}

export function calculatePartialRefund(
  paidAmount: number,
  cancellationFeePct: number,
  fixedDeduction = 0,
) {
  const paidC = toCents(paidAmount);
  const pct = Math.min(100, Math.max(0, Number.isFinite(cancellationFeePct) ? cancellationFeePct : 0));
  const fixedC = toCents(fixedDeduction);
  const pctDeductionC = Math.round((paidC * pct) / 100);
  const deductionC = Math.min(paidC, pctDeductionC + fixedC);
  return {
    paid: fromCents(paidC),
    percentDeduction: fromCents(Math.min(paidC, pctDeductionC)),
    fixedDeduction: fromCents(fixedC),
    totalDeduction: fromCents(deductionC),
    refundable: fromCents(Math.max(0, paidC - deductionC)),
  };
}
