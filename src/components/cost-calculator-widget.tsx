'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, DollarSign, Sparkles, Building2, Calendar, ShieldCheck } from 'lucide-react';

interface ProcedureData {
  name: string;
  specialty: string;
  indiaMin: number;
  indiaMax: number;
  usaCost: number;
  ukCost: number;
  stayDays: number;
}

const PROCEDURES: Record<string, ProcedureData> = {
  cabg: {
    name: 'Coronary Artery Bypass Graft (CABG)',
    specialty: 'Cardiology',
    indiaMin: 4800,
    indiaMax: 6500,
    usaCost: 95000,
    ukCost: 38000,
    stayDays: 7,
  },
  knee: {
    name: 'Total Knee Replacement (Robotic)',
    specialty: 'Orthopedics',
    indiaMin: 4200,
    indiaMax: 5500,
    usaCost: 45000,
    ukCost: 22000,
    stayDays: 5,
  },
  liver: {
    name: 'Living Donor Liver Transplant',
    specialty: 'Organ Transplants',
    indiaMin: 28000,
    indiaMax: 35000,
    usaCost: 350000,
    ukCost: 180000,
    stayDays: 21,
  },
  hip: {
    name: 'Total Hip Replacement (Ceramic)',
    specialty: 'Orthopedics',
    indiaMin: 5200,
    indiaMax: 6800,
    usaCost: 52000,
    ukCost: 24000,
    stayDays: 5,
  },
  spine: {
    name: 'Spine Fusion Microsurgery (TLIF)',
    specialty: 'Neurology',
    indiaMin: 5600,
    indiaMax: 7800,
    usaCost: 65000,
    ukCost: 30000,
    stayDays: 5,
  },
  ivf: {
    name: 'IVF with ICSI & Blastocyst',
    specialty: 'Fertility',
    indiaMin: 3000,
    indiaMax: 4200,
    usaCost: 22000,
    ukCost: 12000,
    stayDays: 1,
  },
};

export function CostCalculatorWidget() {
  const [selectedKey, setSelectedKey] = useState<string>('cabg');
  const [benchmarkCountry, setBenchmarkCountry] = useState<'usa' | 'uk'>('usa');
  const [selectedCity, setSelectedCity] = useState<string>('Delhi NCR');

  const proc = PROCEDURES[selectedKey];
  const benchmarkCost = benchmarkCountry === 'usa' ? proc.usaCost : proc.ukCost;
  const savingsPct = Math.round(((benchmarkCost - proc.indiaMax) / benchmarkCost) * 100);

  return (
    <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xl p-6 relative overflow-hidden">
      <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#f0fdfa] text-[#2f7b62] flex items-center justify-center font-bold">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">International Treatment Cost Calculator</h3>
            <p className="text-xs text-gray-500">Live non-binding surgical package estimates in India</p>
          </div>
        </div>

        <span className="bg-emerald-50 text-[#2f7b62] text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200">
          Save Up to 85%
        </span>
      </div>

      <div className="space-y-4">
        {/* Procedure Selector */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Select Medical Procedure
          </label>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
          >
            {Object.entries(PROCEDURES).map(([key, item]) => (
              <option key={key} value={key}>
                {item.name} ({item.specialty})
              </option>
            ))}
          </select>
        </div>

        {/* City and Comparison Origin */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Destination City
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
            >
              <option value="Delhi NCR">Delhi NCR</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Chennai">Chennai</option>
              <option value="Bangalore">Bangalore</option>
              <option value="Hyderabad">Hyderabad</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Compare Against
            </label>
            <div className="flex bg-gray-100 p-0.5 rounded-xl border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setBenchmarkCountry('usa')}
                className={`flex-1 py-1.5 rounded-lg font-medium transition ${
                  benchmarkCountry === 'usa'
                    ? 'bg-white text-gray-900 shadow-sm font-semibold'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                USA
              </button>
              <button
                type="button"
                onClick={() => setBenchmarkCountry('uk')}
                className={`flex-1 py-1.5 rounded-lg font-medium transition ${
                  benchmarkCountry === 'uk'
                    ? 'bg-white text-gray-900 shadow-sm font-semibold'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                UK
              </button>
            </div>
          </div>
        </div>

        {/* Results Comparison Card */}
        <div className="bg-[#f0fdfa] rounded-xl border border-[#2f7b62]/20 p-4 mt-2">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Estimated Package Range in {selectedCity}:</span>
            <span className="text-[#2f7b62] font-semibold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {savingsPct}% Savings
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-2xl font-black text-[#2f7b62]">
              ${proc.indiaMin.toLocaleString()} – ${proc.indiaMax.toLocaleString()}
            </span>
            <span className="text-xs text-gray-400 font-medium">USD</span>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#2f7b62]/10 text-xs text-gray-600">
            <span>Western Benchmark ({benchmarkCountry.toUpperCase()}):</span>
            <span className="font-semibold text-gray-900 line-through">
              ${benchmarkCost.toLocaleString()} USD
            </span>
          </div>

          <div className="flex items-center justify-between py-1 text-xs text-gray-600">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2f7b62]" />
              Hospital Stay Included:
            </span>
            <span className="font-semibold text-gray-900">{proc.stayDays} Days Inpatient Care</span>
          </div>

          <div className="flex items-center justify-between py-1 text-xs text-gray-600">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2f7b62]" />
              Accreditation Standard:
            </span>
            <span className="font-semibold text-[#2f7b62]">JCI / NABH Quality</span>
          </div>
        </div>

        {/* Action Link */}
        <Link
          href={`/treatments`}
          className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition shadow-md group"
        >
          <span>Explore Package Inclusions & Top Surgeons</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
        </Link>

        <p className="text-[10px] text-gray-400 text-center">
          *Indicative non-binding estimates based on verified Tier 2 datasets. Clinical quote depends on patient scan review.
        </p>
      </div>
    </div>
  );
}
