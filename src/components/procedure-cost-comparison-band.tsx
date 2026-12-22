"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { TranslatedText } from "@/components/translated-text";

import { useState } from "react";
import Link from "@/components/workspace-link";
import { ArrowRight, Scale, ShieldCheck } from "@/components/ui-icons";
import { PriceDisplay } from "@/components/price-display";
import { CountryLabel } from "./country-label";

interface BenchmarkSpec {
  key: string;
  label: string;
  procedure: string;
  stayDays: number;
  indiaUsd: number;
  usUsd: number;
  ukUsd: number;
  uaeUsd: number;
  singaporeUsd: number;
}

const BENCHMARKS: BenchmarkSpec[] = [
  {
    key: "cardiac",
    label: "Cardiac",
    procedure: "Coronary Artery Bypass (CABG)",
    stayDays: 7,
    indiaUsd: 5200,
    usUsd: 95000,
    ukUsd: 48000,
    uaeUsd: 32000,
    singaporeUsd: 25000,
  },
  {
    key: "orthopedics",
    label: "Orthopedics",
    procedure: "Robotic Total Knee Replacement",
    stayDays: 5,
    indiaUsd: 4800,
    usUsd: 45000,
    ukUsd: 26000,
    uaeUsd: 24000,
    singaporeUsd: 21000,
  },
  {
    key: "oncology",
    label: "Oncology",
    procedure: "Robotic Tumor Resection + Chemo Protocol",
    stayDays: 6,
    indiaUsd: 6900,
    usUsd: 78000,
    ukUsd: 39000,
    uaeUsd: 31000,
    singaporeUsd: 29500,
  },
  {
    key: "transplant",
    label: "Organ Transplant",
    procedure: "Living Donor Liver Transplant",
    stayDays: 21,
    indiaUsd: 29500,
    usUsd: 350000,
    ukUsd: 190000,
    uaeUsd: 120000,
    singaporeUsd: 140000,
  },
  {
    key: "neuro",
    label: "Neurosurgery",
    procedure: "Microsurgical Craniotomy / Spine Fusion",
    stayDays: 7,
    indiaUsd: 6800,
    usUsd: 82000,
    ukUsd: 41000,
    uaeUsd: 33000,
    singaporeUsd: 30000,
  },
];

export function ProcedureCostComparisonBand() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [activeKey, setActiveKey] = useState("cardiac");
  const spec = BENCHMARKS.find((b) => b.key === activeKey) || BENCHMARKS[0];
  const rows = [
    { name: "India", value: spec.indiaUsd },
    { name: "United States", value: spec.usUsd },
    { name: "United Kingdom", value: spec.ukUsd },
    { name: "UAE", value: spec.uaeUsd },
    { name: "Singapore", value: spec.singaporeUsd },
  ];
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <section className="border-b border-slate-200 bg-slate-50/60 py-14">
      <div className="container-custom grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="mb-3 text-sm text-[#0B5C4C]">
            <TranslatedText text={"Know the cost"} />
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-[#0B1F3A]">
            <TranslatedText text={"A clearer view"} />
            <br />
            <TranslatedText text={"of treatment costs."} />
          </h2>
          <p className="mt-4 text-base text-slate-500">{spec.procedure}</p>
          <p className="mt-2 text-sm text-slate-500">
            <TranslatedText
              text={
                "Indicative benchmarks. Your hospital confirms the final quote."
              }
            />
          </p>
          <Link
            href="/cost-comparison"
            className="mt-6 inline-block text-sm font-medium text-[#0B5C4C]"
          >
            <TranslatedText text={"Compare total costs"} />
          </Link>
        </div>
        <div>
          <div
            className="mb-6 flex flex-wrap gap-4"
            role="tablist"
            aria-label={uiLabel("Specialty")}
          >
            {BENCHMARKS.map((b) => (
              <button
                role="tab"
                aria-selected={activeKey === b.key}
                key={b.key}
                onClick={() => setActiveKey(b.key)}
                className={
                  "border-b-2 pb-2 text-sm font-medium " +
                  (activeKey === b.key
                    ? "border-[#0B5C4C] text-[#0B5C4C]"
                    : "border-transparent text-slate-500")
                }
              >
                {b.label}
              </button>
            ))}
          </div>
          <div className="space-y-4" role="tabpanel" aria-live="polite">
            {rows.map((r, i) => (
              <div
                key={r.name}
                className="grid grid-cols-[7rem_1fr_6.5rem] items-center gap-3"
              >
                <span
                  className={
                    "text-sm " +
                    (i === 0
                      ? "font-semibold text-[#0B5C4C]"
                      : "text-slate-600")
                  }
                >
                  <CountryLabel name={r.name} />
                </span>
                <div className="h-5 overflow-hidden rounded-sm bg-slate-100">
                  <div
                    style={{ width: (r.value / max) * 100 + "%" }}
                    className={
                      "h-full min-w-1 rounded-sm transition-all duration-500 " +
                      (i === 0 ? "bg-emerald-600" : "bg-slate-300")
                    }
                  />
                </div>
                <span className="text-right text-sm tabular-nums">
                  <PriceDisplay
                    amountUsd={r.value}
                    size="sm"
                    showBaseUsdHint={false}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
