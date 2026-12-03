'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Scale, ShieldCheck } from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';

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
    key: 'cardiac',
    label: 'Cardiac',
    procedure: 'Coronary Artery Bypass (CABG)',
    stayDays: 7,
    indiaUsd: 5200,
    usUsd: 95000,
    ukUsd: 48000,
    uaeUsd: 32000,
    singaporeUsd: 28000,
  },
  {
    key: 'orthopedics',
    label: 'Orthopedics',
    procedure: 'Robotic Total Knee Replacement',
    stayDays: 5,
    indiaUsd: 4800,
    usUsd: 45000,
    ukUsd: 26000,
    uaeUsd: 24000,
    singaporeUsd: 21000,
  },
  {
    key: 'oncology',
    label: 'Oncology',
    procedure: 'Robotic Tumor Resection + Chemo Protocol',
    stayDays: 6,
    indiaUsd: 6900,
    usUsd: 78000,
    ukUsd: 39000,
    uaeUsd: 31000,
    singaporeUsd: 29500,
  },
  {
    key: 'transplant',
    label: 'Organ Transplant',
    procedure: 'Living Donor Liver Transplant',
    stayDays: 21,
    indiaUsd: 29500,
    usUsd: 350000,
    ukUsd: 190000,
    uaeUsd: 120000,
    singaporeUsd: 140000,
  },
  {
    key: 'neuro',
    label: 'Neurosurgery',
    procedure: 'Microsurgical Craniotomy / Spine Fusion',
    stayDays: 7,
    indiaUsd: 6800,
    usUsd: 82000,
    ukUsd: 41000,
    uaeUsd: 33000,
    singaporeUsd: 30000,
  },
];

export function ProcedureCostComparisonBand() {
  const [activeKey, setActiveKey] = useState<string>('cardiac');
  const spec = BENCHMARKS.find((b) => b.key === activeKey) || BENCHMARKS[0];
  const savingsVsUs = Math.round(((spec.usUsd - spec.indiaUsd) / spec.usUsd) * 100);

  return (
    <section className="w-full bg-white border-y border-slate-200/80 py-8 lg:py-10">
      <div className="container-custom space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B5C4C] uppercase tracking-wider">
              <Scale strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span>Interactive Cost Benchmark · Live Currency</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              India vs. US, UK, UAE &amp; Singapore
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BENCHMARKS.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => setActiveKey(b.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  activeKey === b.key
                    ? 'bg-[#0B5C4C] text-white border-[#0B5C4C]'
                    : 'bg-[#FAFAF9] text-slate-600 border-slate-200/80 hover:border-[#0B5C4C]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* High-Density 5-Country Hairline Comparison Grid */}
        <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] overflow-hidden">
          <div className="px-4 py-2.5 bg-white border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#0B1F3A]">{spec.procedure}</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {spec.stayDays}d Inpatient Stay Included
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 px-2 py-0.5 text-[11px] font-semibold text-[#9A6B11]">
                <ShieldCheck strokeWidth={1.35} className="w-3 h-3" />
                Up to {savingsVsUs}% Lower vs. US
              </span>
              <Link
                href="/cost-comparison"
                className="text-xs font-semibold text-[#0B5C4C] hover:text-[#14826D] inline-flex items-center gap-1"
              >
                <span>Full Calculator</span>
                <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
            {/* India Highlighted */}
            <div className="p-4 bg-[#0B5C4C]/[0.05] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0B5C4C]">
                <span>🇮🇳 India (JCI/NABH)</span>
                <span className="rounded bg-[#0B5C4C] text-white px-1.5 py-0.2 text-[9px]">Fixed</span>
              </div>
              <div className="text-lg font-extrabold text-[#0B5C4C]">
                <PriceDisplay amountUsd={spec.indiaUsd} size="md" />
              </div>
              <div className="text-[10px] text-slate-500">Surgeon, OT &amp; Room</div>
            </div>

            {[
              { flag: '🇺🇸', name: 'United States', usd: spec.usUsd },
              { flag: '🇬🇧', name: 'United Kingdom', usd: spec.ukUsd },
              { flag: '🇦🇪', name: 'UAE (Dubai)', usd: spec.uaeUsd },
              { flag: '🇸🇬', name: 'Singapore', usd: spec.singaporeUsd },
            ].map((c) => (
              <div key={c.name} className="p-4 bg-white space-y-1">
                <div className="text-[11px] font-semibold text-slate-600">
                  {c.flag} {c.name}
                </div>
                <div className="text-base font-bold text-slate-500 line-through">
                  <PriceDisplay amountUsd={c.usd} size="sm" showBaseUsdHint={false} />
                </div>
                <div className="text-[10px] text-slate-400">Excludes implants/room</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
