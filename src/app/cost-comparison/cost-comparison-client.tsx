'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { Hospital } from '@/types/database';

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
    id: 'cabg',
    name: 'Coronary Artery Bypass Graft (CABG)',
    specialty: 'Cardiac Sciences',
    indiaMin: 4800,
    indiaMax: 6500,
    indiaStayDays: 7,
    indiaRecoveryDays: 10,
    indiaVisaLogisticsUsd: 950,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 95000,
        maxCost: 130000,
        stayDays: 7,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 48000,
        maxCost: 65000,
        stayDays: 7,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 32000,
        maxCost: 42000,
        stayDays: 6,
        recoveryDays: 10,
        visaLogisticsUsd: 1400,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 38000,
        maxCost: 52000,
        stayDays: 7,
        recoveryDays: 12,
        visaLogisticsUsd: 1800,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 18000,
        maxCost: 25000,
        stayDays: 7,
        recoveryDays: 10,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 14000,
        maxCost: 20000,
        stayDays: 6,
        recoveryDays: 9,
        visaLogisticsUsd: 1050,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Pre-Operative Cardiac Diagnostic Workup',
        india: 'Included (Echo, TMT, Coronary Angiogram verification, Blood Panel)',
        destinationB: 'Billed Separately ($2,500 - $6,000 out-of-pocket)',
        isAdvantage: true,
      },
      {
        feature: 'Chief Surgeon, Anesthetist & Perfusionist Fees',
        india: 'Included in fixed bundled hospital package',
        destinationB: 'Billed as separate individual physician invoices',
        isAdvantage: true,
      },
      {
        feature: 'Modular OT & Heart-Lung Bypass Consumables',
        india: 'Fully included (FDA-approved grafts & sutures)',
        destinationB: 'Included with itemized facility surcharge',
        isAdvantage: false,
      },
      {
        feature: 'ICU / HDU Critical Care Stay',
        india: '3 Days ICU + 4 Days Private Deluxe Inpatient Room',
        destinationB: '2 Days ICU (additional days $4,000/night)',
        isAdvantage: true,
      },
      {
        feature: 'Dedicated International Patient Coordinator & Airport Transfer',
        india: 'Included complimentary (Airport-to-Hospital concierge)',
        destinationB: 'Not provided / Patient self-service logistics',
        isAdvantage: true,
      },
      {
        feature: 'Post-Discharge Cardiac Rehabilitation & 14-Day Rx',
        india: 'Included in discharge protocol',
        destinationB: 'Outpatient rehabilitation copays apply',
        isAdvantage: true,
      },
    ],
  },
  knee: {
    id: 'knee',
    name: 'Total Knee Replacement (Robotic / Navigated)',
    specialty: 'Orthopedics',
    indiaMin: 4200,
    indiaMax: 5500,
    indiaStayDays: 5,
    indiaRecoveryDays: 8,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 45000,
        maxCost: 60000,
        stayDays: 3,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 26000,
        maxCost: 35000,
        stayDays: 4,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 24000,
        maxCost: 32000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1300,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1700,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 14000,
        maxCost: 18000,
        stayDays: 5,
        recoveryDays: 8,
        visaLogisticsUsd: 1050,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 11000,
        maxCost: 15000,
        stayDays: 4,
        recoveryDays: 7,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: 'FDA-Approved High-Flexion Cobalt-Chromium Implant',
        india: 'Included (Stryker / Zimmer Biomet original prosthesis)',
        destinationB: 'Included with variable prosthetic markup',
        isAdvantage: false,
      },
      {
        feature: 'Mako or Cuvis Robotic Computer-Assisted Alignment',
        india: 'Included at zero surcharge in JCI centers',
        destinationB: 'Robotic technology access fee ($3,000+ extra)',
        isAdvantage: true,
      },
      {
        feature: 'Inpatient Stay & Nursing',
        india: '5 Days Private Single Deluxe Room',
        destinationB: '1 - 2 Days Outpatient / Rapid Discharge',
        isAdvantage: true,
      },
      {
        feature: 'Daily Physiotherapist & Gait Training',
        india: 'Twice daily bedside rehabilitation sessions included',
        destinationB: 'Rehabilitation billed separately per session',
        isAdvantage: true,
      },
    ],
  },
  brain: {
    id: 'brain',
    name: 'Brain Tumor Microsurgery (Craniotomy / Neuro-navigation)',
    specialty: 'Neurosciences',
    indiaMin: 6500,
    indiaMax: 9500,
    indiaStayDays: 8,
    indiaRecoveryDays: 14,
    indiaVisaLogisticsUsd: 1100,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 85000,
        maxCost: 120000,
        stayDays: 7,
        recoveryDays: 21,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 42000,
        maxCost: 58000,
        stayDays: 7,
        recoveryDays: 18,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 35000,
        maxCost: 48000,
        stayDays: 6,
        recoveryDays: 14,
        visaLogisticsUsd: 1500,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 44000,
        maxCost: 60000,
        stayDays: 7,
        recoveryDays: 16,
        visaLogisticsUsd: 1900,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 22000,
        maxCost: 30000,
        stayDays: 7,
        recoveryDays: 14,
        visaLogisticsUsd: 1200,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 16000,
        maxCost: 24000,
        stayDays: 6,
        recoveryDays: 12,
        visaLogisticsUsd: 1100,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Intraoperative MRI / Neuro-navigation Guidance',
        india: 'Included (BrainLab / StealthStation intra-op tracking)',
        destinationB: 'Billed separately as high-tech operating room surcharge',
        isAdvantage: true,
      },
      {
        feature: 'Chief Neurosurgeon & Neuro-Anesthetist Fees',
        india: 'Included in fixed surgical package',
        destinationB: 'Billed separately by independent physician groups',
        isAdvantage: true,
      },
      {
        feature: 'Neuro-ICU Critical Monitoring',
        india: '3 Days Dedicated Neuro-ICU + 5 Days Room',
        destinationB: '2 Days ICU max, subsequent days $5,500/night',
        isAdvantage: true,
      },
      {
        feature: 'Histopathology & Molecular Biomarker Testing',
        india: 'Included standard pathology biopsy panel',
        destinationB: 'Genomic assays invoiced by external pathology lab',
        isAdvantage: true,
      },
    ],
  },
  liver: {
    id: 'liver',
    name: 'Living Donor Liver Transplantation',
    specialty: 'Organ Transplants',
    indiaMin: 28000,
    indiaMax: 35000,
    indiaStayDays: 21,
    indiaRecoveryDays: 30,
    indiaVisaLogisticsUsd: 2200,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 350000,
        maxCost: 450000,
        stayDays: 20,
        recoveryDays: 45,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 190000,
        maxCost: 240000,
        stayDays: 21,
        recoveryDays: 35,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 120000,
        maxCost: 160000,
        stayDays: 18,
        recoveryDays: 30,
        visaLogisticsUsd: 2600,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 180000,
        maxCost: 230000,
        stayDays: 21,
        recoveryDays: 35,
        visaLogisticsUsd: 3100,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 90000,
        maxCost: 120000,
        stayDays: 20,
        recoveryDays: 30,
        visaLogisticsUsd: 2100,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 75000,
        maxCost: 95000,
        stayDays: 18,
        recoveryDays: 28,
        visaLogisticsUsd: 1900,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Both Donor & Recipient Surgical Theatres',
        india: 'Simultaneous dual modular OTs included',
        destinationB: 'Donor surgery billed as separate hospitalization',
        isAdvantage: true,
      },
      {
        feature: 'Immunosuppressive Induction Protocol',
        india: 'Initial 21-day hospital immunosuppression included',
        destinationB: 'Biologics & monoclonal antibodies billed separately',
        isAdvantage: true,
      },
      {
        feature: 'Legal Authorization Committee Assistance',
        india: 'Full state transplant authorization documentation support',
        destinationB: 'Hospital ethics legal fees billed separately',
        isAdvantage: true,
      },
      {
        feature: 'Transplant ICU Care',
        india: '14 Days ICU/HDU + 7 Days Inpatient Room',
        destinationB: '7 - 10 Days ICU capped',
        isAdvantage: true,
      },
    ],
  },
  spine: {
    id: 'spine',
    name: 'Spinal Fusion Microsurgery (TLIF 2 Discs)',
    specialty: 'Spine Surgery',
    indiaMin: 5600,
    indiaMax: 7800,
    indiaStayDays: 5,
    indiaRecoveryDays: 10,
    indiaVisaLogisticsUsd: 950,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 65000,
        maxCost: 90000,
        stayDays: 4,
        recoveryDays: 16,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 32000,
        maxCost: 45000,
        stayDays: 5,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1350,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 34000,
        maxCost: 46000,
        stayDays: 5,
        recoveryDays: 12,
        visaLogisticsUsd: 1750,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 17000,
        maxCost: 23000,
        stayDays: 5,
        recoveryDays: 10,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 13000,
        maxCost: 18000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1050,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Titanium Pedicle Screws & PEEK Interbody Cages',
        india: 'Included (US FDA approved implants)',
        destinationB: 'Prosthetic hardware billed at hospital markup',
        isAdvantage: false,
      },
      {
        feature: 'Intraoperative O-Arm / Neuromonitoring',
        india: 'Included real-time spinal cord nerve monitoring',
        destinationB: 'Neuromonitoring technician fee billed extra',
        isAdvantage: true,
      },
      {
        feature: '5 Days Private Inpatient Room & Physical Therapy',
        india: 'Included with daily early mobilization protocol',
        destinationB: 'Discharge typically within 48-72 hours',
        isAdvantage: true,
      },
    ],
  },
  ivf: {
    id: 'ivf',
    name: 'IVF / ICSI Cycle with Blastocyst Culture',
    specialty: 'Fertility & Reproductive',
    indiaMin: 2800,
    indiaMax: 4000,
    indiaStayDays: 14,
    indiaRecoveryDays: 3,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 22000,
        maxCost: 30000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 14000,
        maxCost: 19000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 12000,
        maxCost: 16000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1400,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 15000,
        maxCost: 20000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1800,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 8500,
        maxCost: 12000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 6000,
        maxCost: 9000,
        stayDays: 14,
        recoveryDays: 3,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Ovarian Stimulation Monitoring & Follicular Scans',
        india: 'All ultrasound scans and E2 blood tests included',
        destinationB: 'Ultrasound and estradiol labs billed per visit',
        isAdvantage: true,
      },
      {
        feature: 'ICSI (Intracytoplasmic Sperm Injection) & Laser Hatching',
        india: 'Included in cycle fee',
        destinationB: 'ICSI billed as $2,000 - $3,500 add-on',
        isAdvantage: true,
      },
      {
        feature: 'Blastocyst Embryo Culture to Day 5',
        india: 'Included with high-grade time-lapse incubators',
        destinationB: 'Blastocyst culture add-on fee applies',
        isAdvantage: true,
      },
    ],
  },
  hip: {
    id: 'hip',
    name: 'Total Hip Replacement (Minimally Invasive)',
    specialty: 'Orthopedics',
    indiaMin: 4500,
    indiaMax: 6000,
    indiaStayDays: 5,
    indiaRecoveryDays: 8,
    indiaVisaLogisticsUsd: 900,
    destinations: {
      usa: {
        name: 'United States',
        flag: '🇺🇸',
        minCost: 48000,
        maxCost: 65000,
        stayDays: 3,
        recoveryDays: 14,
        visaLogisticsUsd: 0,
      },
      uk: {
        name: 'United Kingdom',
        flag: '🇬🇧',
        minCost: 28000,
        maxCost: 38000,
        stayDays: 4,
        recoveryDays: 12,
        visaLogisticsUsd: 0,
      },
      uae: {
        name: 'United Arab Emirates',
        flag: '🇦🇪',
        minCost: 25000,
        maxCost: 34000,
        stayDays: 4,
        recoveryDays: 8,
        visaLogisticsUsd: 1300,
      },
      singapore: {
        name: 'Singapore',
        flag: '🇸🇬',
        minCost: 30000,
        maxCost: 40000,
        stayDays: 4,
        recoveryDays: 10,
        visaLogisticsUsd: 1700,
      },
      thailand: {
        name: 'Thailand',
        flag: '🇹🇭',
        minCost: 15000,
        maxCost: 20000,
        stayDays: 5,
        recoveryDays: 8,
        visaLogisticsUsd: 1100,
      },
      turkey: {
        name: 'Turkey',
        flag: '🇹🇷',
        minCost: 12000,
        maxCost: 16000,
        stayDays: 4,
        recoveryDays: 7,
        visaLogisticsUsd: 1000,
      },
    },
    inclusionsComparison: [
      {
        feature: 'Ceramic-on-Polyethylene / Ceramic-on-Ceramic Prosthesis',
        india: 'Included (Stryker / DePuy Johnson & Johnson implant)',
        destinationB: 'Prosthetic hardware billed at hospital markup',
        isAdvantage: false,
      },
      {
        feature: 'Direct Anterior Minimally Invasive Muscle-Sparing Approach',
        india: 'Included standard surgical technique',
        destinationB: 'Specialist surgical premium billed separately',
        isAdvantage: true,
      },
      {
        feature: 'Inpatient Stay & Nursing Care',
        india: '5 Days Private Single Deluxe Room',
        destinationB: '1 - 2 Days rapid outpatient discharge',
        isAdvantage: true,
      },
    ],
  },
};

const DESTINATIONS_META: Record<string, { label: string; flag: string }> = {
  usa: { label: 'United States', flag: '🇺🇸' },
  uk: { label: 'United Kingdom', flag: '🇬🇧' },
  uae: { label: 'United Arab Emirates', flag: '🇦🇪' },
  singapore: { label: 'Singapore', flag: '🇸🇬' },
  thailand: { label: 'Thailand', flag: '🇹🇭' },
  turkey: { label: 'Turkey', flag: '🇹🇷' },
};

export function CostComparisonClient({
  hospitals,
  initialProcedureKey = 'cabg',
  initialDestinationKey = 'usa',
}: {
  hospitals: Partial<Hospital>[];
  initialProcedureKey?: string;
  initialDestinationKey?: string;
}) {
  const router = useRouter();
  const [selectedProcKey, setSelectedProcKey] = useState(
    PROCEDURES_DATA[initialProcedureKey] ? initialProcedureKey : 'cabg'
  );
  const [selectedDestKey, setSelectedDestKey] = useState(
    DESTINATIONS_META[initialDestinationKey] ? initialDestinationKey : 'usa'
  );

  // Quote Request Modal State
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteCreatedCase, setQuoteCreatedCase] = useState<{ id: string; number: string } | null>(null);

  const proc = PROCEDURES_DATA[selectedProcKey];
  const destB = proc.destinations[selectedDestKey] || proc.destinations.usa;

  // Financial Calculations
  const indiaMid = Math.round((proc.indiaMin + proc.indiaMax) / 2);
  const destBMid = Math.round((destB.minCost + destB.maxCost) / 2);
  const netSavingsAmount = Math.max(0, destBMid - indiaMid);
  const savingsPercent = destBMid > 0 ? Math.round((netSavingsAmount / destBMid) * 100) : 0;

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;

    setSubmittingQuote(true);
    try {
      const res = await fetch('/api/cases/book-consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consultType: 'quote_request',
          doctorName: 'Hospital International Patient Desk',
          doctorSpecialty: proc.specialty,
          doctorCity: 'Delhi NCR, Mumbai & Chennai',
          teleconsultFeeUsd: 0,
          slotDate: 'Within 24 Hours',
          slotTime: 'Itemized 3-Hospital Quotation',
          patientName: patientName || 'International Patient',
          patientEmail: patientEmail || 'patient@medbridge-guest.com',
          patientPhone: patientPhone || '',
          patientCountry,
          conditionNotes: `[Itemized Hospital Package Quote Request for ${proc.name} compared against ${destB.name}]: ${clinicalNotes || 'Patient requested comparison quotes across top 3 accredited Indian hospitals with stay length & visa letters.'}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit quote request');
      }

      setQuoteCreatedCase({ id: data.caseId, number: data.caseNumber });
    } catch (err: any) {
      alert(err.message || 'Error creating quote request. Please try again.');
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="bg-[#FAFAF9] min-h-screen py-10 lg:py-12">
      <div className="container-custom space-y-10">
        {/* 1. Header Banner */}
        <section className="bg-white rounded-xl p-6 sm:p-10 border border-slate-200/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAFAF9] text-[#0B5C4C] border border-[#0B5C4C]/20 text-xs font-bold uppercase tracking-wider mb-2">
                <Scale className="w-3.5 h-3.5" />
                <span>Verified Cross-Country Healthcare Economics</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-[#0B1F3A] tracking-tight">
                Cross-Country Procedure Cost Benchmarking
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl leading-relaxed">
                Compare verified surgical package ranges in India&apos;s JCI & NABH accredited hospitals against Western and regional medical tourism hubs. All figures dynamically converted to your preferred currency.
              </p>
            </div>

            <div className="bg-[#FAFAF9] border border-[#0B5C4C]/30 p-4 rounded-2xl flex items-center gap-3 flex-shrink-0">
              <div className="w-12 h-12 rounded-xl bg-[#0B5C4C] text-white flex items-center justify-center font-black text-lg">
                {savingsPercent}%
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Average Net Savings</span>
                <span className="text-xs font-black text-[#0B1F3A]">India vs {destB.name}</span>
              </div>
            </div>
          </div>

          {/* Interactive Procedure & Destination Selectors */}
          <div className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Procedure Dropdown */}
            <div className="md:col-span-6 space-y-1">
              <label className="block text-xs font-bold text-gray-700">
                1. Select Surgical Procedure or Treatment
              </label>
              <select
                value={selectedProcKey}
                onChange={(e) => setSelectedProcKey(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
              >
                {Object.values(PROCEDURES_DATA).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.specialty})
                  </option>
                ))}
              </select>
            </div>

            {/* Destination B Selector */}
            <div className="md:col-span-6 space-y-1">
              <label className="block text-xs font-bold text-gray-700">
                2. Select Comparison Destination (Country B)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {Object.entries(DESTINATIONS_META).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDestKey(key)}
                    className={`py-2 px-1.5 rounded-xl text-xs font-bold transition flex flex-col items-center gap-0.5 border ${
                      selectedDestKey === key
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-sm'
                        : 'bg-gray-50 text-gray-700 border-slate-200/80 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-base leading-none">{meta.flag}</span>
                    <span className="text-[10px] truncate max-w-full">{meta.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Side-by-Side Comparison Dashboard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Card A: India (Destination A) */}
          <div className="lg:col-span-6 bg-white rounded-xl p-6 sm:p-8 border-2 border-[#0B5C4C] shadow-sm flex flex-col justify-between space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-[#0B5C4C] text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider">
              Destination A · Recommended
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🇮🇳</span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#0B1F3A]">India (JCI & NABH Hospitals)</h2>
                  <p className="text-xs text-[#0B5C4C] font-bold">105+ Vetted Tertiary Hospitals</p>
                </div>
              </div>

              {/* Price Range */}
              <div className="bg-[#FAFAF9] rounded-2xl p-4 border border-[#0B5C4C]/20 space-y-1">
                <span className="text-[11px] text-gray-500 font-medium block">
                  Estimated Comprehensive Package
                </span>
                <div className="text-2xl sm:text-3xl font-black text-[#0B5C4C]">
                  <PriceDisplay amount={proc.indiaMin} maxAmount={proc.indiaMax} size="lg" className="text-[#0B5C4C]" />
                </div>
                <span className="text-[10px] text-gray-500 block">
                  Includes Surgeon fees, modular OT, implants & private room
                </span>
              </div>

              {/* Key Operational Metrics */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Hospital Stay</span>
                  <span className="font-extrabold text-gray-900 text-sm">{proc.indiaStayDays} Days</span>
                  <span className="text-[9px] text-gray-400 block">Deluxe private room</span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Local Recovery</span>
                  <span className="font-extrabold text-gray-900 text-sm">{proc.indiaRecoveryDays} Days</span>
                  <span className="text-[9px] text-gray-400 block">Hotel / Guest house</span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Logistics & Visa</span>
                  <div className="font-extrabold text-gray-900 text-sm">
                    <PriceDisplay amountUsd={proc.indiaVisaLogisticsUsd} size="xs" showBaseUsdHint={false} />
                  </div>
                  <span className="text-[9px] text-gray-400 block">e-Med visa + pickup</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowQuoteModal(true)}
                className="w-full bg-[#0B5C4C] hover:bg-[#094A3D] text-white py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>Get Itemized Quote from 3 Indian Hospitals</span>
              </button>
            </div>
          </div>

          {/* Card B: Comparison Destination */}
          <div className="lg:col-span-6 bg-white rounded-xl p-6 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{destB.flag}</span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#0B1F3A]">{destB.name}</h2>
                  <p className="text-xs text-gray-500 font-semibold">Private Hospital Benchmark Rates</p>
                </div>
              </div>

              {/* Price Range */}
              <div className="bg-gray-50 rounded-2xl p-4 border border-slate-200/80 space-y-1">
                <span className="text-[11px] text-gray-500 font-medium block">
                  Estimated Standard Cost (Self-Pay / Private)
                </span>
                <div className="text-2xl sm:text-3xl font-black text-gray-800">
                  <PriceDisplay amount={destB.minCost} maxAmount={destB.maxCost} size="lg" className="text-gray-800" />
                </div>
                <span className="text-[10px] text-gray-500 block">
                  Physician fees & diagnostic imaging often billed separately
                </span>
              </div>

              {/* Key Operational Metrics */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Hospital Stay</span>
                  <span className="font-extrabold text-gray-900 text-sm">{destB.stayDays} Days</span>
                  <span className="text-[9px] text-gray-400 block">Rapid discharge model</span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Local Recovery</span>
                  <span className="font-extrabold text-gray-900 text-sm">{destB.recoveryDays} Days</span>
                  <span className="text-[9px] text-gray-400 block">Rehab center or home</span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block text-[10px] font-medium">Est. Savings in India</span>
                  <span className="font-extrabold text-[#0B5C4C] text-sm">{savingsPercent}%</span>
                  <span className="text-[9px] text-[#0B5C4C] font-semibold block">
                    Save <PriceDisplay amountUsd={netSavingsAmount} size="xs" showBaseUsdHint={false} />
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-emerald-900 block">
                  Estimated Financial Savings in India:
                </span>
                <p className="text-emerald-700 text-[11px]">
                  Same JCI quality, FDA implants & Da Vinci robotics.
                </p>
              </div>
              <div className="text-right">
                <PriceDisplay amountUsd={netSavingsAmount} size="md" className="font-black text-[#0B5C4C]" />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Itemized What's Included vs Excluded Table */}
        <section className="bg-white rounded-xl p-6 sm:p-10 border border-slate-200/80 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B5C4C]">
                Line-by-Line Transparency
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tracking-tight mt-0.5">
                Package Inclusions vs. Exclusions Breakdown
              </h2>
            </div>
            <span className="text-xs text-gray-500 font-medium">
              Comparing {proc.name}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-gray-50/70 text-gray-700 font-bold">
                  <th className="py-3 px-4 w-1/3">Care Element / Clinical Service</th>
                  <th className="py-3 px-4 w-1/3 text-[#0B5C4C]">India (JCI Hospital Package)</th>
                  <th className="py-3 px-4 w-1/3 text-gray-700">{destB.name} (Typical Structure)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {proc.inclusionsComparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/50 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-900">
                      {row.feature}
                    </td>
                    <td className="py-3.5 px-4 text-[#0B5C4C] font-medium">
                      <div className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#0B5C4C] flex-shrink-0 mt-0.5" />
                        <span>{row.india}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600">
                      <div className="flex items-start gap-1.5">
                        {row.isAdvantage ? (
                          <XCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                        )}
                        <span>{row.destinationB}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Featured Partner Hospitals for This Procedure */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B5C4C]">
                Accredited Hospital Network
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tracking-tight">
                Top Indian Centers Performing {proc.name}
              </h2>
            </div>
            <Link
              href="/hospitals"
              className="text-xs font-bold text-[#0B5C4C] hover:underline flex items-center gap-1"
            >
              <span>View all 105+ hospitals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {hospitals.slice(0, 4).map((hosp) => (
              <div
                key={hosp.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:shadow-md transition space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {hosp.accreditations?.slice(0, 2).map((acc) => (
                      <span
                        key={acc}
                        className="bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-bold px-2 py-0.5 rounded"
                      >
                        {acc}
                      </span>
                    ))}
                  </div>

                  <h3 className="font-extrabold text-sm text-gray-900 leading-snug">
                    {hosp.name}
                  </h3>

                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    <span>{hosp.city}, India</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <div className="text-[10px] text-gray-400">
                    From <PriceDisplay amountUsd={proc.indiaMin} size="xs" className="font-black text-[#0B5C4C]" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(true)}
                    className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-3 py-1.5 rounded-xl text-xs font-bold"
                  >
                    Request Quote
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Ethics & Transparency Notice */}
        <section className="bg-gray-100/70 border border-slate-200/80 rounded-2xl p-5 text-xs text-gray-500 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-gray-700">
            <ShieldCheck className="w-4 h-4 text-[#0B5C4C]" />
            <span>Fair Healthcare Price Benchmarking Disclosure</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            All procedural benchmark cost ranges presented above are derived from real hospital clinical packages, verified published institutional schedules, and international patient billing registries. Figures represent estimated typical ranges for non-complicated adult surgeries and may vary depending on patient age, comorbidities, pre-existing conditions, choice of room category, and surgeon discretion.
          </p>
        </section>
      </div>

      {/* Quote Request Modal */}
      {showQuoteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200 space-y-5">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                  Accredited Hospital Packages
                </span>
                <h3 className="font-extrabold text-lg text-[#0B1F3A] mt-0.5">
                  Get Itemized Quote from 3 Indian Hospitals
                </h3>
                <p className="text-xs text-gray-500">
                  Procedure: <strong className="text-gray-800">{proc.name}</strong>
                </p>
              </div>

              <button
                onClick={() => {
                  setShowQuoteModal(false);
                  setQuoteCreatedCase(null);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quoteCreatedCase ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-14 h-14 bg-emerald-100 text-[#0B5C4C] rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-black text-[#0B1F3A]">Quote Request Initiated</h4>
                <p className="text-xs text-gray-600 max-w-sm mx-auto">
                  Your request for itemized comparison quotes for <strong>{proc.name}</strong> has been assigned to senior international care coordinators.
                </p>
                <div className="bg-[#FAFAF9] border border-[#0B5C4C]/30 p-3 rounded-xl inline-block">
                  <span className="text-[11px] text-gray-500 block">Case Tracking Reference:</span>
                  <span className="font-mono font-black text-lg text-[#0B5C4C]">{quoteCreatedCase.number}</span>
                </div>
                <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuoteModal(false);
                      router.push(`/patient/cases/${quoteCreatedCase.id}`);
                    }}
                    className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition shadow"
                  >
                    Open Patient Journey
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuoteModal(false);
                      setQuoteCreatedCase(null);
                    }}
                    className="bg-gray-100 text-gray-700 px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-gray-200 transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Tariq Al-Mansoor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      placeholder="tariq@example.com"
                      className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">WhatsApp / Phone</label>
                    <input
                      type="tel"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+971 50 123 4567"
                      className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Country of Origin *</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  >
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Saudi Arabia">Saudi Arabia</option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="Bangladesh">Bangladesh</option>
                    <option value="Uzbekistan">Uzbekistan</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Clinical Notes or Specific Hospital Preference
                  </label>
                  <textarea
                    rows={3}
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Mention preferred hospitals (e.g. Medanta, Apollo, Fortis), current medical reports available, or travel timeline..."
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(false)}
                    className="px-4 py-2 border rounded-xl text-gray-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingQuote}
                    className="bg-[#0B5C4C] hover:bg-[#094A3D] text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-1.5 transition shadow"
                  >
                    {submittingQuote ? 'Creating Quote Case...' : 'Request Binding Quotes'}
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
