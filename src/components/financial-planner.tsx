"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import {useLanguage} from "@/context/language-context";
import { useState } from "react";
import {
  DEFAULT_BUDGET_CATEGORIES,
  calculateScenarioBudget,
  buildInstalmentSchedule,
  calculatePartialRefund,
  type BudgetCategoryItem,
} from "@/lib/financial-planning";
import { csvCell } from "@/lib/journey-planning";

const currencies = ["USD", "INR", "EUR", "GBP", "AED", "SAR", "KES", "NGN"];

export function FinancialPlanner() {
  const {t:uiLabel}=useInterfaceLanguage();
  const { t } = useLanguage();
  const [currency, setCurrency] = useState("USD");
  const [items, setItems] = useState<BudgetCategoryItem[]>(DEFAULT_BUDGET_CATEGORIES);
  const [contingencyPct, setContingencyPct] = useState(15);
  const [depositPct, setDepositPct] = useState(25);
  const [instalments, setInstalments] = useState(2);
  const [startDate, setStartDate] = useState("");
  const [paidInput, setPaidInput] = useState(0);
  const [cancelPct, setCancelPct] = useState(10);
  const [fixedFee, setFixedFee] = useState(0);

  const summary = calculateScenarioBudget(items, contingencyPct);
  const schedule = buildInstalmentSchedule(summary.expected, depositPct, instalments, startDate || null);
  const refund = calculatePartialRefund(paidInput || summary.expected, cancelPct, fixedFee);

  const fmt = (n: number) => `${currency} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  function updateItem(id: string, field: "min" | "expected" | "max", value: string) {
    const num = Math.max(0, Number(value) || 0);
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: num } : it)));
  }

  function exportCsv() {
    const rows: unknown[][] = [
      ["Category", `Min (${currency})`, `Expected (${currency})`, `Max (${currency})`],
      ...items.map((i) => [i.label, i.min, i.expected, i.max]),
      ["Subtotal", summary.min, summary.expected, summary.max],
      [`Contingency (${summary.contingencyPct}%)`, "", summary.contingencyAmount, ""],
      ["Expected total with contingency", "", summary.expectedWithContingency, ""],
      [],
      ["Payment schedule", "Due date", `Amount (${currency})`],
      ...schedule.map((s) => [s.label, s.dueDate || "TBD", s.amount]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `medbridge-financial-plan-${currency}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="mt-6 min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium text-[#0B1F3A]">{t("Budget planner")}</h2>
          <p className="text-xs text-[#475569]"><UiCopy value="Local planning calculator only — does not collect payments, reserve funds, or issue tax invoices."/></p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select aria-label={uiLabel("Currency")} className="editorial-field w-28" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="button" onClick={exportCsv} className="editorial-button-outline">{t("Export CSV")}</button>
          <button type="button" onClick={() => window.print()} className="editorial-button-outline">{t("Print")}</button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[#475569]">
              <th className="py-2 pr-3"><UiCopy value="Category"/></th>
              <th className="py-2 pr-3"><UiCopy value="Minimum"/></th>
              <th className="py-2 pr-3"><UiCopy value="Expected"/></th>
              <th className="py-2"><UiCopy value="Maximum"/></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-slate-100">
                <td className="py-2 pr-3 font-medium text-[#0B1F3A]">{item.label}</td>
                {(["min", "expected", "max"] as const).map((field) => (
                  <td key={field} className="py-1.5 pr-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label={`${item.label} ${field}`}
                      value={item[field] || ""}
                      placeholder="0"
                      onChange={(e) => updateItem(item.id, field, e.target.value)}
                      className="editorial-field w-28 py-1 text-xs"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
          <p className="text-[#475569]"><UiCopy value="Minimum scenario"/></p>
          <p className="mt-1 text-lg font-medium text-[#0B1F3A]">{fmt(summary.min)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
          <p className="text-[#475569]"><UiCopy value="Expected scenario"/></p>
          <p className="mt-1 text-lg font-medium text-[#0B1F3A]">{fmt(summary.expected)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
          <p className="text-[#475569]"><UiCopy value="Maximum scenario"/></p>
          <p className="mt-1 text-lg font-medium text-[#0B1F3A]">{fmt(summary.max)}</p>
        </div>
        <div className="rounded-xl border border-[#0B5C4C]/30 bg-[#eff7f3] p-3">
          <p className="text-[#0B5C4C]"><UiCopy value="Expected +"/> {summary.contingencyPct}<UiCopy value="% contingency"/></p>
          <p className="mt-1 text-lg font-medium text-[#0B1F3A]">{fmt(summary.expectedWithContingency)}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 border-t pt-4">
        <div className="space-y-3">
          <h3 className="font-medium text-[#0B1F3A]">Deposit &amp; instalment estimate</h3>
          <div className="grid gap-2 sm:grid-cols-2 text-xs">
            <label><UiCopy value="Contingency (%)"/><input type="number" min="0" max="100" value={contingencyPct} onChange={(e) => setContingencyPct(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
            <label><UiCopy value="Deposit (%)"/><input type="number" min="0" max="100" value={depositPct} onChange={(e) => setDepositPct(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
            <label><UiCopy value="Remaining instalments"/><input type="number" min="0" max="12" value={instalments} onChange={(e) => setInstalments(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
            <label><UiCopy value="Deposit date (optional)"/><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="editorial-field mt-1" /></label>
          </div>
          {!!schedule.length && (
            <ul className="divide-y divide-slate-100 text-xs">
              {schedule.map((row) => (
                <li key={row.index} className="flex justify-between py-1.5">
                  <span className="text-[#475569]">{row.label}{row.dueDate ? ` · ${row.dueDate}` : ""}</span>
                  <strong className="text-[#0B1F3A]">{fmt(row.amount)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-medium text-[#0B1F3A]"><UiCopy value="Partial refund estimator"/></h3>
          <div className="grid gap-2 sm:grid-cols-3 text-xs">
            <label><UiCopy value="Paid amount"/><input type="number" min="0" value={paidInput || ""} placeholder={String(summary.expected)} onChange={(e) => setPaidInput(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
            <label><UiCopy value="Cancellation fee (%)"/><input type="number" min="0" max="100" value={cancelPct} onChange={(e) => setCancelPct(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
            <label><UiCopy value="Fixed deduction"/><input type="number" min="0" value={fixedFee || ""} placeholder="0" onChange={(e) => setFixedFee(Number(e.target.value) || 0)} className="editorial-field mt-1" /></label>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 text-xs space-y-1">
            <p className="flex justify-between"><span><UiCopy value="Total deductions"/></span><strong>{fmt(refund.totalDeduction)}</strong></p>
            <p className="flex justify-between text-[#0B5C4C]"><span><UiCopy value="Estimated refundable"/></span><strong>{fmt(refund.refundable)}</strong></p>
            <p className="text-[#475569] pt-1"><UiCopy value="Confirm actual cancellation terms in your hospital or partner agreement before paying."/></p>
          </div>
        </div>
      </div>
    </section>
  );
}
