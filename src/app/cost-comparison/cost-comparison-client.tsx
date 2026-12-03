"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Scale,
  Sparkles,
  CheckCircle2,
  XCircle,
  Building2,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Plane,
  Clock,
  TrendingDown,
  FileCheck2,
  AlertCircle,
  HelpCircle,
  Send,
  X,
} from "lucide-react";
import { PriceDisplay } from "@/components/price-display";
import { Hospital } from "@/types/database";

interface ProcedureBenchmark {
  id: string;
  name: string;
  specialty: string;
  indiaMin: number;
  indiaMax: number;
  indiaStayDays: number;
  indiaRecoveryDays: number;
  indiaVisaLogisticsUsd: number;
  destinations: Record<
    string,
    {
      name: string;
      flag: string;
      minCost: number;
      maxCost: number;
      stayDays: number;
      recoveryDays: number;
      visaLogisticsUsd: number;
    }
  >;
  inclusionsComparison: {
    feature: string;
    india: string;
    destinationB: string;
    isAdvantage: boolean;
  }[];
}

const PROCEDURES_DATA: Record<string, ProcedureBenchmark> = {
  cabg: {
    id: "cabg",
    name: "Coronary Artery Bypass Graft (CABG)",
    specialty: "Cardiac Sciences",
    indiaMin: 4800,
    indiaMax: 6500,
    indiaStayDays: 7,
    indiaRecoveryDays: 10,
    indiaVisaLogisticsUsd: 950,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 95000,
        maxCost: 130000,
        stayDays: 7,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 48000,
        maxCost: 65000,
        stayDays: 7,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 32000,
        maxCost: 42000,
        stayDays: 6,
        recoveryDays: 10,
        visaLogisticsUsd: 1400,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 38000,
        maxCost: 52000,
        stayDays: 7,
        recoveryDays: 12,
        visaLogisticsUsd: 1800,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 18000,
        maxCost: 25000,
        stayDays: 7,
        recoveryDays: 10,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 14000,
        maxCost: 20000,
        stayDays: 6,
        recoveryDays: 9,
        visaLogisticsUsd: 1050,
      },
    },
    inclusionsComparison: [
      {
        feature: "Pre-Operative Cardiac Diagnostic Workup",
        india:
          "Included (Echo, TMT, Coronary Angiogram verification, Blood Panel)",
        destinationB: "Billed Separately ($2,500 - $6,000 out-of-pocket)",
        isAdvantage: true,
      },
      {
        feature: "Chief Surgeon, Anesthetist & Perfusionist Fees",
        india: "Included in fixed bundled hospital package",
        destinationB: "Billed as separate individual physician invoices",
        isAdvantage: true,
      },
      {
        feature: "Modular OT & Heart-Lung Bypass Consumables",
        india: "Fully included (FDA-approved grafts & sutures)",
        destinationB: "Included with itemized facility surcharge",
        isAdvantage: false,
      },
      {
        feature: "ICU / HDU Critical Care Stay",
        india: "3 Days ICU + 4 Days Private Deluxe Inpatient Room",
        destinationB: "2 Days ICU (additional days $4,000/night)",
        isAdvantage: true,
      },
      {
        feature:
          "Dedicated International Patient Coordinator & Airport Transfer",
        india: "Included complimentary (Airport-to-Hospital concierge)",
        destinationB: "Not provided / Patient self-service logistics",
        isAdvantage: true,
      },
      {
        feature: "Post-Discharge Cardiac Rehabilitation & 14-Day Rx",
        india: "Included in discharge protocol",
        destinationB: "Outpatient rehabilitation copays apply",
        isAdvantage: true,
      },
    ],
  },
  knee: {
    id: "knee",
    name: "Total Knee Replacement (Robotic / Navigated)",
    specialty: "Orthopedics",
    indiaMin: 4200,
    indiaMax: 5500,
    indiaStayDays: 5,
    indiaRecoveryDays: 8,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 45000,
        maxCost: 60000,
        stayDays: 3,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 26000,
        maxCost: 35000,
        stayDays: 4,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 24000,
        maxCost: 32000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1300,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1700,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 14000,
        maxCost: 18000,
        stayDays: 5,
        recoveryDays: 8,
        visaLogisticsUsd: 1050,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 11000,
        maxCost: 15000,
        stayDays: 4,
        recoveryDays: 7,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: "FDA-Approved High-Flexion Cobalt-Chromium Implant",
        india: "Included (Stryker / Zimmer Biomet original prosthesis)",
        destinationB: "Included with variable prosthetic markup",
        isAdvantage: false,
      },
      {
        feature: "Mako or Cuvis Robotic Computer-Assisted Alignment",
        india: "Included at zero surcharge in JCI centers",
        destinationB: "Robotic technology access fee ($3,000+ extra)",
        isAdvantage: true,
      },
      {
        feature: "Inpatient Stay & Nursing",
        india: "5 Days Private Single Deluxe Room",
        destinationB: "1 - 2 Days Outpatient / Rapid Discharge",
        isAdvantage: true,
      },
      {
        feature: "Daily Physiotherapist & Gait Training",
        india: "Twice daily bedside rehabilitation sessions included",
        destinationB: "Rehabilitation billed separately per session",
        isAdvantage: true,
      },
    ],
  },
  brain: {
    id: "brain",
    name: "Brain Tumor Microsurgery (Craniotomy / Neuro-navigation)",
    specialty: "Neurosciences",
    indiaMin: 6500,
    indiaMax: 9500,
    indiaStayDays: 8,
    indiaRecoveryDays: 14,
    indiaVisaLogisticsUsd: 1100,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 85000,
        maxCost: 120000,
        stayDays: 7,
        recoveryDays: 21,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 42000,
        maxCost: 58000,
        stayDays: 7,
        recoveryDays: 18,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 35000,
        maxCost: 48000,
        stayDays: 6,
        recoveryDays: 14,
        visaLogisticsUsd: 1500,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 44000,
        maxCost: 60000,
        stayDays: 7,
        recoveryDays: 16,
        visaLogisticsUsd: 1900,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 22000,
        maxCost: 30000,
        stayDays: 7,
        recoveryDays: 14,
        visaLogisticsUsd: 1200,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 16000,
        maxCost: 24000,
        stayDays: 6,
        recoveryDays: 12,
        visaLogisticsUsd: 1100,
      },
    },
    inclusionsComparison: [
      {
        feature: "Intraoperative MRI / Neuro-navigation Guidance",
        india: "Included (BrainLab / StealthStation intra-op tracking)",
        destinationB: "Billed separately as high-tech operating room surcharge",
        isAdvantage: true,
      },
      {
        feature: "Chief Neurosurgeon & Neuro-Anesthetist Fees",
        india: "Included in fixed surgical package",
        destinationB: "Billed separately by independent physician groups",
        isAdvantage: true,
      },
      {
        feature: "Neuro-ICU Critical Monitoring",
        india: "3 Days Dedicated Neuro-ICU + 5 Days Room",
        destinationB: "2 Days ICU max, subsequent days $5,500/night",
        isAdvantage: true,
      },
      {
        feature: "Histopathology & Molecular Biomarker Testing",
        india: "Included standard pathology biopsy panel",
        destinationB: "Genomic assays invoiced by external pathology lab",
        isAdvantage: true,
      },
    ],
  },
  liver: {
    id: "liver",
    name: "Living Donor Liver Transplantation",
    specialty: "Organ Transplants",
    indiaMin: 28000,
    indiaMax: 35000,
    indiaStayDays: 21,
    indiaRecoveryDays: 30,
    indiaVisaLogisticsUsd: 2200,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 350000,
        maxCost: 450000,
        stayDays: 20,
        recoveryDays: 45,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 190000,
        maxCost: 240000,
        stayDays: 21,
        recoveryDays: 35,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 120000,
        maxCost: 160000,
        stayDays: 18,
        recoveryDays: 30,
        visaLogisticsUsd: 2600,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 180000,
        maxCost: 230000,
        stayDays: 21,
        recoveryDays: 35,
        visaLogisticsUsd: 3100,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 90000,
        maxCost: 120000,
        stayDays: 20,
        recoveryDays: 30,
        visaLogisticsUsd: 2100,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 75000,
        maxCost: 95000,
        stayDays: 18,
        recoveryDays: 28,
        visaLogisticsUsd: 1900,
      },
    },
    inclusionsComparison: [
      {
        feature: "Both Donor & Recipient Surgical Theatres",
        india: "Simultaneous dual modular OTs included",
        destinationB: "Donor surgery billed as separate hospitalization",
        isAdvantage: true,
      },
      {
        feature: "Immunosuppressive Induction Protocol",
        india: "Initial 21-day hospital immunosuppression included",
        destinationB: "Biologics & monoclonal antibodies billed separately",
        isAdvantage: true,
      },
      {
        feature: "Legal Authorization Committee Assistance",
        india: "Full state transplant authorization documentation support",
        destinationB: "Hospital ethics legal fees billed separately",
        isAdvantage: true,
      },
      {
        feature: "Transplant ICU Care",
        india: "14 Days ICU/HDU + 7 Days Inpatient Room",
        destinationB: "7 - 10 Days ICU capped",
        isAdvantage: true,
      },
    ],
  },
  spine: {
    id: "spine",
    name: "Spinal Fusion Microsurgery (TLIF 2 Discs)",
    specialty: "Spine Surgery",
    indiaMin: 5600,
    indiaMax: 7800,
    indiaStayDays: 5,
    indiaRecoveryDays: 10,
    indiaVisaLogisticsUsd: 950,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 65000,
        maxCost: 90000,
        stayDays: 4,
        recoveryDays: 16,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 32000,
        maxCost: 45000,
        stayDays: 5,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1350,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 34000,
        maxCost: 46000,
        stayDays: 5,
        recoveryDays: 12,
        visaLogisticsUsd: 1750,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 17000,
        maxCost: 23000,
        stayDays: 5,
        recoveryDays: 10,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 13000,
        maxCost: 18000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1050,
      },
    },
    inclusionsComparison: [
      {
        feature: "Titanium Pedicle Screws & PEEK Interbody Cages",
        india: "Included (US FDA approved implants)",
        destinationB: "Prosthetic hardware billed at hospital markup",
        isAdvantage: false,
      },
      {
        feature: "Intraoperative O-Arm / Neuromonitoring",
        india: "Included real-time spinal cord nerve monitoring",
        destinationB: "Neuromonitoring technician fee billed extra",
        isAdvantage: true,
      },
      {
        feature: "5 Days Private Inpatient Room & Physical Therapy",
        india: "Included with daily early mobilization protocol",
        destinationB: "Discharge typically within 48-72 hours",
        isAdvantage: true,
      },
    ],
  },
  ivf: {
    id: "ivf",
    name: "IVF / ICSI Cycle with Blastocyst Culture",
    specialty: "Fertility & Reproductive",
    indiaMin: 2800,
    indiaMax: 4000,
    indiaStayDays: 14,
    indiaRecoveryDays: 3,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 22000,
        maxCost: 30000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 14000,
        maxCost: 19000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 12000,
        maxCost: 16000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1400,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 15000,
        maxCost: 20000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1800,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 8500,
        maxCost: 12000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 6000,
        maxCost: 9000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: "Ovarian Stimulation Monitoring & Follicular Scans",
        india: "All ultrasound scans and E2 blood tests included",
        destinationB: "Ultrasound and estradiol labs billed per visit",
        isAdvantage: true,
      },
      {
        feature: "ICSI (Intracytoplasmic Sperm Injection) & Laser Hatching",
        india: "Included in cycle fee",
        destinationB: "ICSI billed as $2,000 - $3,500 add-on",
        isAdvantage: true,
      },
      {
        feature: "Blastocyst Embryo Culture to Day 5",
        india: "Included with high-grade time-lapse incubators",
        destinationB: "Blastocyst culture add-on fee applies",
        isAdvantage: true,
      },
    ],
  },
  hip: {
    id: "hip",
    name: "Total Hip Replacement (Minimally Invasive)",
    specialty: "Orthopedics",
    indiaMin: 4500,
    indiaMax: 6000,
    indiaStayDays: 5,
    indiaRecoveryDays: 8,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: "United States",
        flag: "🇺🇸",
        minCost: 48000,
        maxCost: 65000,
        stayDays: 3,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: "United Kingdom",
        flag: "🇬🇧",
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: "United Arab Emirates",
        flag: "🇦🇪",
        minCost: 25000,
        maxCost: 34000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1300,
      },
      singapore: {
        name: "Singapore",
        flag: "🇸🇬",
        minCost: 30000,
        maxCost: 40000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1700,
      },
      thailand: {
        name: "Thailand",
        flag: "🇹🇭",
        minCost: 15000,
        maxCost: 20000,
        stayDays: 5,
        recoveryDays: 8,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: "Turkey",
        flag: "🇹🇷",
        minCost: 12000,
        maxCost: 16000,
        stayDays: 4,
        recoveryDays: 7,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: "Ceramic-on-Polyethylene / Ceramic-on-Ceramic Prosthesis",
        india: "Included (Stryker / DePuy Johnson & Johnson implant)",
        destinationB: "Prosthetic hardware billed at hospital markup",
        isAdvantage: false,
      },
      {
        feature: "Direct Anterior Minimally Invasive Muscle-Sparing Approach",
        india: "Included standard surgical technique",
        destinationB: "Specialist surgical premium billed separately",
        isAdvantage: true,
      },
      {
        feature: "Inpatient Stay & Nursing Care",
        india: "5 Days Private Single Deluxe Room",
        destinationB: "1 - 2 Days rapid outpatient discharge",
        isAdvantage: true,
      },
    ],
  },
};

const DESTINATIONS_META: Record<string, { label: string; flag: string }> = {
  usa: { label: "United States", flag: "🇺🇸" },
  uk: { label: "United Kingdom", flag: "🇬🇧" },
  uae: { label: "United Arab Emirates", flag: "🇦🇪" },
  singapore: { label: "Singapore", flag: "🇸🇬" },
  thailand: { label: "Thailand", flag: "🇹🇭" },
  turkey: { label: "Turkey", flag: "🇹🇷" },
};

export function CostComparisonClient({
  initialProcedureKey = "cabg",
  initialDestinationKey = "usa",
}: {
  hospitals?: Pick<
    Hospital,
    "id" | "name" | "city" | "accreditations" | "image_url" | "public_rating"
  >[];
  initialProcedureKey?: string;
  initialDestinationKey?: string;
}) {
  const [procedure, setProcedure] = useState(
    PROCEDURES_DATA[initialProcedureKey] ? initialProcedureKey : "cabg",
  );
  const [destination, setDestination] = useState(initialDestinationKey);
  const [travel, setTravel] = useState(950);
  const proc = PROCEDURES_DATA[procedure] || PROCEDURES_DATA.cabg;
  const dest = proc.destinations[destination] || proc.destinations.usa;
  const india = (proc.indiaMin + proc.indiaMax) / 2;
  const overseas = (dest.minCost + dest.maxCost) / 2;
  const max = Math.max(india + travel, overseas + dest.visaLogisticsUsd);
  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <p className="mb-3 text-sm text-[#0B5C4C]">Plan with clarity</p>
        <h1 className="text-4xl font-semibold tracking-tight text-[#0B1F3A]">
          The full cost of care.
        </h1>
        <p className="mt-4 text-base text-slate-500">
          Compare treatment ranges and travel costs. Final pricing comes from
          your hospital.
        </p>
      </header>
      <div className="flex flex-wrap gap-5 border-y border-slate-200 py-6">
        <label className="text-sm text-slate-500">
          Procedure
          <select
            value={procedure}
            onChange={(e) => setProcedure(e.target.value)}
            className="mt-2 block max-w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-[#0B1F3A]"
          >
            {Object.values(PROCEDURES_DATA).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-500">
          Compare with
          <select
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="mt-2 block rounded-lg border border-slate-300 bg-white p-3 text-base text-[#0B1F3A]"
          >
            {Object.entries(proc.destinations).map(([key, d]) => (
              <option key={key} value={key}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-500">
          India travel budget (USD)
          <input
            type="number"
            min="0"
            value={travel}
            onChange={(e) =>
              setTravel(Math.max(0, Number(e.target.value) || 0))
            }
            className="mt-2 block w-48 rounded-lg border border-slate-300 p-3 text-base text-[#0B1F3A]"
          />
        </label>
      </div>
      <div className="space-y-8" aria-live="polite">
        {[
          {
            name: "India",
            min: proc.indiaMin,
            max: proc.indiaMax,
            travel,
            stay: proc.indiaStayDays,
            total: india + travel,
          },
          {
            name: dest.name,
            min: dest.minCost,
            max: dest.maxCost,
            travel: dest.visaLogisticsUsd,
            stay: dest.stayDays,
            total: overseas + dest.visaLogisticsUsd,
          },
        ].map((r, i) => (
          <div key={r.name}>
            <div className="mb-3 flex justify-between gap-4">
              <h2 className="text-xl font-semibold text-[#0B1F3A]">{r.name}</h2>
              <span className="text-lg font-semibold">
                <PriceDisplay amountUsd={r.total} size="md" />{" "}
                <span className="text-sm font-normal text-slate-500">
                  estimated total
                </span>
              </span>
            </div>
            <div className="h-8 overflow-hidden rounded-sm bg-slate-100">
              <div
                style={{ width: (r.total / max) * 100 + "%" }}
                className={
                  "h-full transition-all duration-500 " +
                  (i === 0 ? "bg-emerald-600" : "bg-slate-300")
                }
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-500">
              <span>
                Treatment{" "}
                <PriceDisplay
                  amountUsd={r.min}
                  maxAmountUsd={r.max}
                  size="sm"
                />
              </span>
              <span>
                Travel <PriceDisplay amountUsd={r.travel} size="sm" />
              </span>
              <span>{r.stay} hospital days</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-6 border-y border-slate-200 py-8">
        <div>
          <p className="text-sm text-slate-500">Estimated difference</p>
          <p className="mt-2 text-3xl font-semibold text-[#0B5C4C]">
            <PriceDisplay
              amountUsd={Math.abs(
                overseas + dest.visaLogisticsUsd - india - travel,
              )}
              size="lg"
            />
          </p>
        </div>
        <button
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("open_quote_modal", {
                detail: { procedure: proc.name, specialty: proc.specialty },
              }),
            )
          }
          className="rounded-full bg-[#0B5C4C] px-6 py-3 text-base font-medium text-white"
        >
          Request itemized quote
        </button>
      </div>
      <p className="text-sm leading-6 text-slate-500">
        Illustrative benchmarks; scope, implants, complications and recovery
        needs affect the final price. Travel amounts are planning inputs.
      </p>
    </div>
  );
}
