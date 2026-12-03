'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Scale,
  Sparkles,
  AlertCircle,
  Globe2,
  TrendingDown,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';

interface BenchmarkProcedure {
  name: string;
  specialty: string;
  indiaMin: number;
  indiaMax: number;
  costs: Record<string, number>;
  stayDays: number;
  inclusions: string[];
}

const PROCEDURES: Record<string, BenchmarkProcedure> = {
  cabg: {
    name: 'Coronary Artery Bypass Graft (CABG)',
    specialty: 'Cardiac Sciences',
    indiaMin: 4800,
    indiaMax: 6500,
    costs: {
      usa: 95000,
      uk: 48000,
      uae: 32000,
      singapore: 28000,
      thailand: 18500,
    },
    stayDays: 7,
    inclusions: ['Pre-op Echo & Angiogram', 'Perfusionist & Lead Surgeon Fees', '6 Days ICU & Room', 'Airport Reception'],
  },
  knee: {
    name: 'Total Knee Replacement (Robotic)',
    specialty: 'Orthopedics',
    indiaMin: 4200,
    indiaMax: 5500,
    costs: {
      usa: 45000,
      uk: 26000,
      uae: 24000,
      singapore: 21000,
      thailand: 14000,
    },
    stayDays: 5,
    inclusions: ['FDA-Approved High-Flexion Implant', 'Computer-Navigated OT', 'Daily Physical Therapy', 'Medicines'],
  },
  liver: {
    name: 'Living Donor Liver Transplantation',
    specialty: 'Organ Transplants',
    indiaMin: 28000,
    indiaMax: 35000,
    costs: {
      usa: 350000,
      uk: 190000,
      uae: 120000,
      singapore: 140000,
      thailand: 95000,
    },
    stayDays: 21,
    inclusions: ['Donor & Recipient Modular OTs', '14 Days ICU & HDU Care', 'Cross-Matching Panel', 'Legal Clearances'],
  },
  spine: {
    name: 'Spine Fusion Microsurgery (TLIF 2 Discs)',
    specialty: 'Neurosciences',
    indiaMin: 5600,
    indiaMax: 7800,
    costs: {
      usa: 65000,
      uk: 32000,
      uae: 28000,
      singapore: 24000,
      thailand: 16000,
    },
    stayDays: 5,
    inclusions: ['Titanium Pedicle Screws & Cages', 'Intraoperative O-arm Navigation', 'Neuro-monitoring', 'Rehab Training'],
  },
  brain: {
    name: 'Brain Tumor Microsurgery (Craniotomy)',
    specialty: 'Neurosciences',
    indiaMin: 6500,
    indiaMax: 9500,
    costs: {
      usa: 85000,
      uk: 42000,
      uae: 35000,
      singapore: 32000,
      thailand: 22000,
    },
    stayDays: 8,
    inclusions: ['Intraoperative Neuro-navigation', 'Senior Neurosurgeon Fees', '3 Days Neuro-ICU Care', 'Histopathology'],
  },
  hip: {
    name: 'Total Hip Replacement (Ceramic-on-Poly)',
    specialty: 'Orthopedics',
    indiaMin: 5200,
    indiaMax: 6800,
    costs: {
      usa: 48000,
      uk: 24000,
      uae: 22000,
      singapore: 20000,
      thailand: 13500,
    },
    stayDays: 5,
    inclusions: ['Imported Ceramic Hip Bearing', 'Laminar Flow Theatre', 'Daily Physiotherapy', 'Gait Training'],
  },
  ivf: {
    name: 'IVF with ICSI Fertility Cycle',
    specialty: 'Reproductive Medicine',
    indiaMin: 3200,
    indiaMax: 4500,
    costs: {
      usa: 22000,
      uk: 14000,
      uae: 11500,
      singapore: 12000,
      thailand: 8500,
    },
    stayDays: 1,
    inclusions: ['All Stimulation Ultrasound Scans', 'Oocyte Retrieval Procedure', 'ICSI & Blastocyst Culture', 'Embryo Transfer'],
  },
};

const COUNTRIES = [
  { key: 'usa', label: 'United States', short: 'USA', flag: '🇺🇸' },
  { key: 'uk', label: 'United Kingdom', short: 'UK', flag: '🇬🇧' },
  { key: 'uae', label: 'United Arab Emirates', short: 'UAE', flag: '🇦🇪' },
  { key: 'singapore', label: 'Singapore', short: 'Singapore', flag: '🇸🇬' },
  { key: 'thailand', label: 'Thailand', short: 'Thailand', flag: '🇹🇭' },
];

export function ProcedureCostComparisonBand() {
  const [selectedProcKey, setSelectedProcKey] = useState<string>('cabg');
  const [selectedCountryKey, setSelectedCountryKey] = useState<string>('usa');

  const proc = PROCEDURES[selectedProcKey];
  const country = COUNTRIES.find((c) => c.key === selectedCountryKey) || COUNTRIES[0];
  const foreignCost = proc.costs[selectedCountryKey] || proc.costs.usa;

  const savingsPercent = Math.round(((foreignCost - proc.indiaMax) / foreignCost) * 100);
  const absoluteSavings = foreignCost - proc.indiaMax;

  return (
    <section className="w-full bg-[#2f7b62] text-white py-12 lg:py-16">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Context & Guarantees */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 bg-white/15 text-emerald-100 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>Cost Benchmarking</span>
            </span>

            <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Save 70%–85% on <br />
              <span className="text-emerald-200">World-Class Surgery</span>
            </h2>

            <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed max-w-md">
              India&apos;s JCI accredited hospitals deliver the exact same surgical implants and robotic technology at 70%–85% lower costs than {country.label}.
            </p>

            <div className="space-y-2 pt-1 text-xs text-emerald-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>All-inclusive packages: Surgeon, OT & room stay bundled</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Direct hospital pricing: Zero hidden markups or fees</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Free concierge: Medical visa letters & airport pickup</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={`/cost-comparison?procedure=${selectedProcKey}&country=${selectedCountryKey}`}
                className="inline-flex items-center gap-2 bg-white text-[#2f7b62] hover:bg-emerald-50 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm transition shadow-md hover:scale-105 active:scale-95"
              >
                <span>Compare All Countries →</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Dual-Country Comparison Card */}
          <div className="lg:col-span-7 min-w-0 w-full bg-white text-gray-900 rounded-3xl p-5 sm:p-8 shadow-2xl border border-emerald-800/20 space-y-5 overflow-hidden">
            {/* 1. Procedure Pill Selector */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                1. Select Medical Procedure
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 max-w-full">
                {Object.entries(PROCEDURES).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedProcKey(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${selectedProcKey === key
                        ? 'bg-[#2f7b62] text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {item.name.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Country Pill Selector */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                2. Select Benchmark Destination Country
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 max-w-full">
                {COUNTRIES.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setSelectedCountryKey(c.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${selectedCountryKey === c.key
                        ? 'bg-[#0f1b2d] text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    <span>{c.flag}</span>
                    <span>{c.short}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Procedure Title & Savings Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-y border-gray-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62] bg-[#f0fdfa] px-2.5 py-0.5 rounded-md border border-[#2f7b62]/20">
                  {proc.specialty}
                </span>
                <h3 className="font-extrabold text-base sm:text-lg text-gray-900 mt-1">{proc.name}</h3>
              </div>
              <span className="bg-emerald-50 text-[#2f7b62] text-xs font-black px-3 py-1.5 rounded-full border border-emerald-200 w-fit shrink-0">
                Save Up to {savingsPercent}% in India
              </span>
            </div>

            {/* Side-by-Side Dual Comparison Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Destination A: India */}
              <div className="bg-[#f0fdfa] p-5 rounded-2xl border-2 border-[#2f7b62] space-y-2 relative">
                <span className="absolute -top-2.5 left-4 bg-[#2f7b62] text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Destination A · India (JCI/NABH)
                </span>
                <div className="text-xs text-gray-500 font-semibold pt-1">All-Inclusive Surgical Package</div>
                <div className="text-xl sm:text-2xl font-black text-[#2f7b62]">
                  <PriceDisplay
                    amountUsd={proc.indiaMin}
                    maxAmountUsd={proc.indiaMax}
                    size="md"
                    className="text-[#2f7b62]"
                  />
                </div>
                <div className="text-[11px] text-emerald-900 font-bold">
                  {proc.stayDays} Days Inpatient Stay Included
                </div>
                <ul className="text-[10px] text-gray-600 space-y-0.5 pt-1 border-t border-emerald-200/50">
                  {proc.inclusions.slice(0, 3).map((inc, i) => (
                    <li key={i} className="flex items-center gap-1">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span className="truncate">{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Destination B: Selected Country */}
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-2 relative">
                <span className="absolute -top-2.5 left-4 bg-gray-800 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Destination B · {country.label} {country.flag}
                </span>
                <div className="text-xs text-gray-500 font-semibold pt-1">Standard Private Hospital Cost</div>
                <div className="text-xl sm:text-2xl font-bold text-gray-700 line-through">
                  <PriceDisplay amountUsd={foreignCost} size="md" showBaseUsdHint={false} />
                </div>
                <div className="text-[11px] text-red-600 font-bold">
                  Surgeon, OT & Bed Billed Separately
                </div>
                <div className="text-[10px] text-gray-500 pt-1 border-t border-gray-200">
                  Typical outpatient recovery and consumables excluded.
                </div>
              </div>
            </div>

            {/* Direct Savings Callout */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#2f7b62] text-white flex items-center justify-center font-black">
                  %
                </div>
                <div>
                  <div className="font-extrabold text-gray-900">
                    Net Estimated Savings with MedBridge India:
                  </div>
                  <div className="text-[11px] text-gray-600">
                    Same FDA-approved prosthetics & JCI accredited infection control
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-lg font-black text-[#2f7b62]">
                  <PriceDisplay amountUsd={absoluteSavings} size="sm" className="text-[#2f7b62]" />
                </div>
                <div className="text-[10px] text-emerald-800 font-bold">({savingsPercent}% Less)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
