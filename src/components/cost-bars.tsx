"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { TranslatedText } from "@/components/translated-text";
import { PriceDisplay } from "./price-display";
import { PROCEDURES_DATA } from "@/lib/cost-benchmarks";
import { CountryLabel } from "./country-label";
export function CostBars({
  procedureKey = "cabg",
  indiaUsd,
}: {
  procedureKey?: string;
  indiaUsd?: number;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const p = PROCEDURES_DATA[procedureKey];
  if (!p)
    return (
      <section aria-label={uiLabel("International cost comparison")}>
        <div className="divide-y divide-slate-200/70">
          {["India", "United States", "United Kingdom", "UAE", "Singapore"].map(
            (name, index) => (
              <div
                key={name}
                className="flex justify-between gap-4 py-4 text-sm"
              >
                <span
                  className={index === 0 ? "text-[#0B5C4C]" : "text-slate-500"}
                >
                  <CountryLabel name={name} />
                </span>
                {index === 0 && indiaUsd != null ? (
                  <PriceDisplay amountUsd={indiaUsd} size="sm" />
                ) : (
                  <span className="text-slate-400">
                    <TranslatedText text={"Quote required"} />
                  </span>
                )}
              </div>
            ),
          )}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          <TranslatedText
            text={
              "Comparable international benchmarks are unavailable for this procedure."
            }
          />
        </p>
      </section>
    );
  const rows = [
    { name: "India", value: indiaUsd ?? (p.indiaMin + p.indiaMax) / 2 },
    ...["usa", "uk", "uae", "singapore"].map((key) => ({
      name: p.destinations[key].name,
      value: (p.destinations[key].minCost + p.destinations[key].maxCost) / 2,
    })),
  ];
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <section aria-label={uiLabel("Indicative international cost comparison")}>
      <div className="space-y-5">
        {rows.map((r, i) => (
          <div
            key={r.name}
            className="grid grid-cols-[110px_1fr] items-center gap-x-4 gap-y-2 sm:grid-cols-[140px_1fr_130px]"
          >
            <span
              className={
                "text-sm " +
                (i === 0 ? "font-medium text-[#0B5C4C]" : "text-slate-500")
              }
            >
              <CountryLabel name={r.name} />
            </span>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={
                  "h-full rounded-full " +
                  (i === 0 ? "bg-[#0B5C4C]" : "bg-slate-300")
                }
                style={{ width: Math.max(3, (r.value / max) * 100) + "%" }}
              />
            </div>
            <span className="col-start-2 text-sm sm:col-start-auto sm:text-right">
              <PriceDisplay amountUsd={r.value} size="sm" />
            </span>
          </div>
        ))}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        {indiaUsd != null
          ? uiLabel("India uses the lowest matching catalog estimate. ")
          : uiLabel("Illustrative planning benchmarks. ")}
        <TranslatedText
          text={
            "Overseas amounts are planning benchmarks, not live provider quotes. Travel and clinical complexity may change totals."
          }
        />
      </p>
    </section>
  );
}
export function benchmarkKey(text: string) {
  const t = text.toLowerCase();
  if (/knee/.test(t)) return "knee";
  if (/hip/.test(t)) return "hip";
  if (/liver/.test(t)) return "liver";
  if (/kidney/.test(t)) return "kidney";
  if (/cabg|bypass/.test(t)) return "cabg";
  return Object.keys(PROCEDURES_DATA).find((k) => t.includes(k)) || "";
}
