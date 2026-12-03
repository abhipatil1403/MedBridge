'use client';

import { useState } from 'react';
import { PortalShell } from '@/components/portal-shell';
import { SmartMedicalImage } from '@/components/smart-image';
import {
  Plane,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Building2,
  Users,
  AlertCircle,
  PhoneCall,
  Car,
  Printer,
  Globe2,
} from 'lucide-react';

const COUNTRY_VISA_PROFILES: Record<
  string,
  {
    code: string;
    eligibleEVisa: boolean;
    visaCategory: string;
    attendantLimit: string;
    processingWindow: string;
    yellowFeverRequired: boolean;
    notes: string;
    checklist: string[];
  }
> = {
  'United Arab Emirates': {
    code: 'M-1 / M-3',
    eligibleEVisa: true,
    visaCategory: 'Indian e-Medical Visa (60-Day Triple Entry)',
    attendantLimit: 'Up to 2 companions (e-Medical Attendant)',
    processingWindow: '48–72 Hours',
    yellowFeverRequired: false,
    notes: 'Direct online filing at indianvisaonline.gov.in; no physical embassy interview required.',
    checklist: [
      'Passport valid ≥ 6 months from arrival with 2 blank pages',
      'Official Hospital Invitation Letter on JCI/NABH letterhead',
      'Recent white-background digital photo + passport bio scan',
      'UAE Emirates ID / Residency copy (if non-citizen resident)',
    ],
  },
  'Saudi Arabia': {
    code: 'M-1 / M-3',
    eligibleEVisa: true,
    visaCategory: 'Indian e-Medical Visa (60-Day Triple Entry)',
    attendantLimit: 'Up to 2 companions (e-Medical Attendant)',
    processingWindow: '48–72 Hours',
    yellowFeverRequired: false,
    notes: 'Biometric capture completed on arrival at Delhi/Mumbai/Chennai e-Visa counters.',
    checklist: [
      'Passport valid ≥ 6 months from arrival',
      'Hospital Invitation Letter with MedBridge reference code',
      'Digital passport scan & recent 2×2 inch photograph',
      'Confirmed return flight & recovery hotel address',
    ],
  },
  Kenya: {
    code: 'M-1 / M-3',
    eligibleEVisa: true,
    visaCategory: 'Indian e-Medical Visa (60-Day Triple Entry)',
    attendantLimit: 'Up to 2 companions (e-Medical Attendant)',
    processingWindow: '72 Hours',
    yellowFeverRequired: true,
    notes: 'Yellow Fever Vaccination Card is MANDATORY at Indian immigration upon arrival from East Africa.',
    checklist: [
      'Original International Yellow Fever Vaccination Certificate (≥ 10 days old)',
      'Oral Polio Vaccination (OPV) card where applicable',
      'Passport valid ≥ 6 months + Hospital Invitation Letter',
      'Return ticket & proof of funds / hospital quote',
    ],
  },
  Nigeria: {
    code: 'M-1 / M-3',
    eligibleEVisa: false,
    visaCategory: 'Regular Paper Medical Visa (High Commission Abuja / Lagos)',
    attendantLimit: 'Up to 2 Medical Attendant Visas',
    processingWindow: '4–6 Business Days',
    yellowFeverRequired: true,
    notes: 'Requires Embassy-addressed Hospital Invitation Letter + Yellow Fever & Polio certificates.',
    checklist: [
      'Hospital Visa Invitation Letter addressed directly to High Commission of India, Abuja/Lagos',
      'Valid Yellow Fever & OPV vaccination certificates',
      'Passport valid ≥ 6 months + 6-month bank statement',
      'Signed referral letter from local Nigerian physician',
    ],
  },
  'United Kingdom': {
    code: 'M-1 / M-3',
    eligibleEVisa: true,
    visaCategory: 'Indian e-Medical Visa (60-Day Triple Entry)',
    attendantLimit: 'Up to 2 companions (e-Medical Attendant)',
    processingWindow: '48–72 Hours',
    yellowFeverRequired: false,
    notes: 'Fast-track online e-Medical approval via indianvisaonline.gov.in.',
    checklist: [
      'UK Passport valid ≥ 6 months with 2 blank pages',
      'Hospital Invitation Letter on official letterhead',
      'Recent medical diagnosis / referral notes',
    ],
  },
  Bangladesh: {
    code: 'M-1 / M-3',
    eligibleEVisa: false,
    visaCategory: 'IVAC Medical Visa (Dhaka / Chattogram / Sylhet)',
    attendantLimit: 'Up to 2 Attendants (Medical Attendant)',
    processingWindow: '3–5 Business Days',
    yellowFeverRequired: false,
    notes: 'Requires hospital invitation letter matching IVAC appointment slot.',
    checklist: [
      'Passport valid ≥ 6 months + National ID copy',
      'Hospital Invitation Letter addressed to High Commission of India, Dhaka',
      'Local specialist referral & recent diagnostic summary',
      'Bank solvency / endorsement proof',
    ],
  },
};

export default function MedicalVisaPage() {
  const [selectedOrigin, setSelectedOrigin] = useState<string>('United Arab Emirates');
  const [patientName] = useState('Amara Al-Mansoor');
  const [passportNumber] = useState('N78492019');
  const [hospitalName] = useState('BLK-Max Super Speciality Hospital');
  const [treatingDoctor] = useState('Dr. Rajesh Sharma (Director, CTVS)');
  const [procedureName] = useState('Coronary Artery Bypass Graft (CABG)');
  const [admissionDate] = useState('2026-12-10');

  const visaSpec =
    COUNTRY_VISA_PROFILES[selectedOrigin] || COUNTRY_VISA_PROFILES['United Arab Emirates'];

  return (
    <PortalShell
      role="patient"
      title="e-Medical Visa (M-1 / M-3) & Arrival Concierge"
      subtitle="Interactive country-to-India checklist generator, official hospital invitation letter, and Delhi airport tarmac pickup."
    >
      <div className="space-y-5">
        {/* 1. Interactive Country-to-India e-Medical Visa Checklist Generator */}
        <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                  Interactive M-1 / M-3 Generator
                </span>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  Country-to-India Medical Visa Checklist
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <Globe2 strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                <select
                  value={selectedOrigin}
                  onChange={(e) => setSelectedOrigin(e.target.value)}
                  aria-label="Origin Country"
                  className="bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
                >
                  {Object.keys(COUNTRY_VISA_PROFILES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Key Visa Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] p-2.5">
                <span className="text-[10px] text-slate-400 block">Visa Class</span>
                <span className="font-bold text-[#0B5C4C]">{visaSpec.code}</span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] p-2.5">
                <span className="text-[10px] text-slate-400 block">Processing</span>
                <span className="font-bold text-[#0B1F3A]">{visaSpec.processingWindow}</span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] p-2.5">
                <span className="text-[10px] text-slate-400 block">Online e-Visa</span>
                <span className={`font-bold ${visaSpec.eligibleEVisa ? 'text-[#0B5C4C]' : 'text-[#9A6B11]'}`}>
                  {visaSpec.eligibleEVisa ? 'Eligible' : 'Embassy / IVAC'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] p-2.5">
                <span className="text-[10px] text-slate-400 block">Yellow Fever Card</span>
                <span className={`font-bold ${visaSpec.yellowFeverRequired ? 'text-rose-600' : 'text-slate-600'}`}>
                  {visaSpec.yellowFeverRequired ? 'Mandatory' : 'Not Required'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#0B1F3A]">{visaSpec.visaCategory}</div>
              <p className="text-xs text-slate-500">{visaSpec.notes}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {visaSpec.checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200/60 bg-[#FAFAF9] p-2.5 flex items-start gap-2 text-xs text-[#0B1F3A]"
                  >
                    <CheckCircle2 strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://indianvisaonline.gov.in/evisa/tvoa.html"
                target="_blank"
                rel="noreferrer"
                className="bg-[#0B5C4C] hover:bg-[#14826D] text-white px-4 py-2 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5"
              >
                <span>Open Indian Visa Portal</span>
                <ExternalLink strokeWidth={1.35} className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://wa.me/919811122222"
                target="_blank"
                rel="noreferrer"
                className="bg-[#FAFAF9] border border-slate-200/80 hover:border-[#0B5C4C] text-[#0B1F3A] px-4 py-2 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5"
              >
                <PhoneCall strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
                <span>WhatsApp Visa Desk</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200/80 bg-[#FAFAF9] p-5 flex flex-col justify-between space-y-3">
            <SmartMedicalImage
              src="/images/concierge-arrival.jpg"
              fallbackSrc="/images/concierge-arrival.jpg"
              alt="Delhi Airport Medical Concierge Arrival"
              entityType="scene"
              aspectRatio="16/10"
              wrapperClassName="rounded-xl"
            />
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-[#0B1F3A] flex items-center gap-1.5">
                <Car strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                <span>Airport Tarmac Reception Included</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Ground mobility partner meets you at IGI Terminal 3 arrivals with wheelchair &amp; interpreter support.
              </p>
            </div>
          </div>
        </div>

        {/* 2. Official Hospital Visa Invitation Letter Preview */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                Official Embassy Document
              </span>
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Hospital Medical Visa Invitation Letter
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-[#0B5C4C] hover:bg-[#14826D] text-white px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>

          <div className="border border-slate-200/80 rounded-xl p-5 bg-[#FAFAF9] text-xs space-y-3.5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-[#0B1F3A]">
                  <Building2 strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                  <span>{hospitalName}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  International Patients Department · JCI &amp; NABH Accredited · New Delhi
                </p>
              </div>
              <span className="rounded-md border border-[#0B5C4C]/30 bg-white px-2 py-1 font-mono text-[10px] font-bold text-[#0B5C4C]">
                Ref: BLK/MED-VISA/2026/0491
              </span>
            </div>

            <div className="space-y-2 text-slate-700 leading-relaxed">
              <div className="font-bold text-[#0B1F3A]">
                TO: HIGH COMMISSION / EMBASSY OF INDIA — {selectedOrigin.toUpperCase()}
              </div>
              <p>
                This officially certifies that <strong>{patientName}</strong> (Citizen of{' '}
                <strong>{selectedOrigin}</strong>, Passport <strong>{passportNumber}</strong>) is scheduled for{' '}
                <strong>{procedureName}</strong> under <strong>{treatingDoctor}</strong> (Provisional Admission:{' '}
                <strong>{admissionDate}</strong>).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div className="rounded-lg bg-white border border-slate-200/80 p-2">
                  <span className="text-[10px] text-slate-400 block">Visa Recommended</span>
                  <strong className="text-[#0B1F3A]">{visaSpec.code}</strong>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/80 p-2">
                  <span className="text-[10px] text-slate-400 block">Attendants</span>
                  <strong className="text-[#0B1F3A]">{visaSpec.attendantLimit}</strong>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/80 p-2">
                  <span className="text-[10px] text-slate-400 block">Hospital Verification</span>
                  <strong className="text-[#0B5C4C] inline-flex items-center gap-1">
                    <ShieldCheck strokeWidth={1.35} className="w-3.5 h-3.5" />
                    Verified Signatory
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
