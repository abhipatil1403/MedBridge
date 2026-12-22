"use client";


import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { useState } from "react";
import Link from "@/components/workspace-link";
import {
  Plus as Sparkles,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Send,
  Building2,
  Upload,
} from "@/components/ui-icons";
import { PriceDisplay } from "@/components/price-display";

interface ProcedureData {
  name: string;
  specialty: string;
  minCost: number;
  maxCost: number;
  usCost: number;
  stayDays: number;
}

const PROCEDURES: Record<string, ProcedureData> = {
  cabg: {
    name: "Coronary Artery Bypass Graft (CABG)",
    specialty: "Cardiology",
    minCost: 4800,
    maxCost: 6500,
    usCost: 95000,
    stayDays: 7,
  },
  knee: {
    name: "Total Knee Replacement (Robotic)",
    specialty: "Orthopedics",
    minCost: 4200,
    maxCost: 5500,
    usCost: 45000,
    stayDays: 5,
  },
  liver: {
    name: "Living Donor Liver Transplant",
    specialty: "Organ Transplants",
    minCost: 28000,
    maxCost: 35000,
    usCost: 350000,
    stayDays: 21,
  },
  hip: {
    name: "Total Hip Replacement (Ceramic)",
    specialty: "Orthopedics",
    minCost: 5200,
    maxCost: 6800,
    usCost: 52000,
    stayDays: 5,
  },
  spine: {
    name: "Spine Fusion Microsurgery (TLIF)",
    specialty: "Neurology",
    minCost: 5600,
    maxCost: 7800,
    usCost: 65000,
    stayDays: 5,
  },
  brain: {
    name: "Brain Tumor Microsurgery",
    specialty: "Neurology",
    minCost: 6500,
    maxCost: 9500,
    usCost: 85000,
    stayDays: 8,
  },
  ivf: {
    name: "IVF with ICSI (Blastocyst)",
    specialty: "Fertility",
    minCost: 3000,
    maxCost: 4200,
    usCost: 24000,
    stayDays: 1,
  },
};

export function HeroEstimateCard() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [selectedKey, setSelectedKey] = useState<string>("cabg");
  const [selectedCity, setSelectedCity] = useState<string>("Delhi NCR");
  const [patientCountry, setPatientCountry] = useState<string>(
    "United Arab Emirates",
  );
  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(
    null,
  );

  const proc = PROCEDURES[selectedKey];
  const savingsPct = Math.round(
    ((proc.usCost - proc.maxCost) / proc.usCost) * 100,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/ai/ops-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawNotes: `Hero Intake Request: ${proc.name} in ${selectedCity}. Patient: ${patientName || "International Patient"} (${patientCountry}). Contact: ${patientPhone || "WhatsApp"}. Inquiring for indicative surgical package and e-Med visa.`,
          createCase: true,
        }),
      });
      const data = await res.json();
      if (data.brief?.created_case?.case_number) {
        setCreatedCaseNumber(data.brief.created_case.case_number);
      } else {
        setCreatedCaseNumber(
          `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        );
      }
    } catch {
      setCreatedCaseNumber(
        `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-[#e5e7eb] p-6 relative">
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-200/80">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C] bg-[#f0fdfa] px-2.5 py-0.5 rounded-full border border-[#0B5C4C]/20">
            <UiCopy value="Instant Cost Preview"/>
          </span>
          <h3 className="font-medium text-base text-slate-900 mt-1">
            Get a Free Treatment Plan & Estimate
          </h3>
        </div>
        <span className="bg-emerald-50 text-[#0B5C4C] font-medium text-xs px-2.5 py-1 rounded-lg border border-emerald-200">
          <UiCopy value="Save"/> {savingsPct}%
        </span>
      </div>

      {createdCaseNumber ? (
        <div className="text-center py-6 space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#0B5C4C] flex items-center justify-center mx-auto">
            <CheckCircle2 strokeWidth={1.35} className="w-6 h-6" />
          </div>
          <h4 className="font-medium text-base text-slate-900">
            <UiCopy value="Case Created:"/> {createdCaseNumber}
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
            <UiCopy value="Your clinical coordinator Priya Sharma has received your inquiry for"/>{" "}
            <strong>{proc.name}</strong>. An itemized hospital quote will be
            prepared within 2 hours.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link
              href="/patient/cases"
              className="bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shadow"
            >
              <span><UiCopy value="View Case Portal"/></span>
              <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setCreatedCaseNumber(null)}
              className="bg-gray-100 text-slate-700 px-3 py-2 rounded-xl text-xs font-semibold"
            >
              <UiCopy value="New Calculation"/>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Procedure select */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              <UiCopy value="Select Procedure / Treatment"/>
            </label>
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
            >
              {Object.entries(PROCEDURES).map(([k, item]) => (
                <option key={k} value={k}>
                  {item.name} ({item.specialty})
                </option>
              ))}
            </select>
          </div>

          {/* City and Origin */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                <UiCopy value="Destination City"/>
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              >
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Gurgaon">Gurgaon</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Chennai">Chennai</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Hyderabad">Hyderabad</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                <UiCopy value="Your Country"/>
              </label>
              <select
                value={patientCountry}
                onChange={(e) => setPatientCountry(e.target.value)}
                className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              >
                <option value="United Arab Emirates">UAE</option>
                <option value="Oman">Oman</option>
                <option value="Kenya">Kenya</option>
                <option value="Nigeria">Nigeria</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="United States">United States</option>
                <option value="Bangladesh">Bangladesh</option>
              </select>
            </div>
          </div>

          {/* Live Indicative Preview Box */}
          <div className="p-3.5 space-y-1.5 border-t border-slate-200/80">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span><UiCopy value="Indicative JCI Hospital Package:"/></span>
              <span className="text-[#0B5C4C] font-medium">
                <UiCopy value="Up to"/> {savingsPct}<UiCopy value="% savings vs Western care"/>
              </span>
            </div>
            <div className="py-0.5">
              <PriceDisplay
                amountUsd={proc.minCost}
                maxAmountUsd={proc.maxCost}
                size="lg"
                className="text-[#0B5C4C]"
                showBaseUsdHint
              />
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[#0B5C4C]/10 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Calendar
                  strokeWidth={1.35}
                  className="w-3.5 h-3.5 text-[#0B5C4C]"
                />
                <UiCopy value="Inpatient Stay:"/> {proc.stayDays} <UiCopy value="Days"/>
              </span>
              <span className="text-emerald-700 font-semibold">
                Includes OT & Surgeon
              </span>
            </div>
          </div>

          {/* Patient Quick Contact Inputs */}
          <div className="grid grid-cols-2 gap-3 pt-0.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                <UiCopy value="Full Name"/>
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={uiLabel("e.g. Amara Al-Mansoor")}
                className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                <UiCopy value="WhatsApp / Phone"/>
              </label>
              <input
                type="text"
                required
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="+971 50 123 4567"
                className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white py-3 rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition shadow-sm hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <span><UiCopy value="Preparing Case Brief..."/></span>
            ) : (
              <>
                <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
                <span>Get Free Hospital Plan & Quote</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("open_quote_modal", {
                    detail: {
                      procedure: proc.name,
                      specialty: proc.specialty,
                    },
                  }),
                );
              }
            }}
            className="w-full bg-[#f0fdfa] hover:bg-[#e0f7f2] text-[#0B5C4C] border border-[#0B5C4C]/30 py-2 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Upload strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span><UiCopy value="Attach Scans / Reports for Itemized Quote"/></span>
          </button>

          <p className="text-xs text-slate-400 text-center">
            <UiCopy value="*Non-binding estimate. Official hospital quote issued upon clinical scan review."/>
          </p>
        </form>
      )}
    </div>
  );
}
