'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
  Building2,
  PhoneCall,
  Clock,
  ArrowRight,
  Plane,
  HeartHandshake,
  FileCheck2,
  Lock,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';
import { QuoteModal } from '@/components/quote-modal';

interface Deliverable {
  name: string;
  category: string;
  selfServe: boolean | string;
  assisted: boolean | string;
  vip: boolean | string;
  tooltip: string;
}

const DELIVERABLES: Deliverable[] = [
  {
    name: 'JCI & NABH Hospital Catalog Access',
    category: 'Discovery & Benchmarking',
    selfServe: 'Full Access (105+ Hospitals)',
    assisted: 'Full Access + Shortlisting',
    vip: 'Priority Quaternary Hospital Access',
    tooltip: 'Direct access to search and benchmark accredited tertiary care centers across India.',
  },
  {
    name: 'Multi-Hospital Itemized Quote Comparison',
    category: 'Discovery & Benchmarking',
    selfServe: false,
    assisted: '2–3 Hospitals (24–48h SLA)',
    vip: '3–5 Hospitals (Expedited 24h SLA)',
    tooltip: 'Formal, itemized hospital quotes with surgeon fees, OT time, ICU days, and consumables.',
  },
  {
    name: 'Official Hospital e-Medical Visa Invitation Letter',
    category: 'Visa & Travel Compliance',
    selfServe: false,
    assisted: '1 Patient + 2 Attendants',
    vip: 'Expedited Embassy Dossier (Patient + 3)',
    tooltip: 'Official invitation letter from treating hospital required for Indian e-Medical Visa approval.',
  },
  {
    name: 'Pre-Travel Teleconsultation with Lead Surgeon',
    category: 'Clinical Assessment',
    selfServe: 'Standard Fee ($35–$60)',
    assisted: '1 Complimentary Video Consult',
    vip: '2 Video Consults + Second Opinion',
    tooltip: 'Secure telemedicine session with board-certified attending surgeon prior to international flight.',
  },
  {
    name: 'Dedicated Clinical Care Coordinator',
    category: 'Care Coordination',
    selfServe: false,
    assisted: 'Dedicated WhatsApp / Phone Desk',
    vip: 'Dedicated Senior Care Manager & Bedside',
    tooltip: 'Dedicated coordinator assisting with appointments, hospital admission, and liaison.',
  },
  {
    name: 'Airport Arrival Reception & Transfer',
    category: 'Ground Logistics',
    selfServe: false,
    assisted: 'Private AC Sedan Transfer',
    vip: 'Tarmac / VIP Terminal + Premium SUV',
    tooltip: 'Chauffeured transit directly from arrival terminal to hotel or hospital admission wing.',
  },
  {
    name: '24/7 Dedicated Native Medical Interpreter',
    category: 'Language Support',
    selfServe: false,
    assisted: 'In-Hospital Language Support',
    vip: '24/7 Dedicated Native Interpreter',
    tooltip: 'Certified medical interpreters in Arabic, French, Russian, Swahili, Uzbek, and Bengali.',
  },
  {
    name: 'Sanitized Hospital-Adjacent Hotel Concierge',
    category: 'Accommodation',
    selfServe: 'Self Booking via Links',
    assisted: 'Curated 3/4-Star Apartment Stays',
    vip: '5-Star Serviced Suites with Kitchenette',
    tooltip: 'Hygienic recovery stays located within 2 km of treating hospital with wheelchair access.',
  },
  {
    name: 'Local 5G SIM Card & Forex Concierge',
    category: 'Ground Logistics',
    selfServe: false,
    assisted: 'Local SIM + Currency Exchange Escort',
    vip: 'Pre-Activated 5G eSIM + Doorstep Forex',
    tooltip: 'Assistance setting up local cellular data and competitive foreign currency exchange.',
  },
  {
    name: 'In-Hospital Bedside Companion & Discharge Escort',
    category: 'In-Patient Assistance',
    selfServe: false,
    assisted: 'Admission & Discharge Escort',
    vip: 'Daily In-Hospital Bedside Liaison',
    tooltip: 'On-ground coordinator assisting with admission billing, pharmacy delivery, and discharge papers.',
  },
  {
    name: 'Fit to Fly Certification & Medical Clearance',
    category: 'Visa & Travel Compliance',
    selfServe: false,
    assisted: 'Standard Airline Clearance',
    vip: 'Airline MEDIF Medical Clearance Dossier',
    tooltip: 'Doctor certified Fit to Fly clearance letter and stretcher/oxygen coordination if required.',
  },
  {
    name: '90-Day Post-Discharge Telemedicine Check-ins',
    category: 'Post-Op Follow-up',
    selfServe: false,
    assisted: '2 Follow-up Digital Reviews',
    vip: 'Unlimited Follow-ups for 90 Days',
    tooltip: 'Post-operative wound healing surveillance and prescription adjustments after returning home.',
  },
];

export function CarePackagesClient() {
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'Free' | 'Assisted' | 'Concierge'>('Assisted');

  const handleSelectTier = (tier: 'Free' | 'Assisted' | 'Concierge') => {
    setSelectedTier(tier);
    setQuoteModalOpen(true);
  };

  return (
    <>
      <div className="space-y-12">
        {/* Tier Cards Top Overview (3-Column Dense Cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tier 1: Self-Serve Discovery */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Tier 1 · Unassisted
                </span>
                <span className="bg-gray-100 text-gray-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Self-Service
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-[#0f1b2d]">Self-Serve Discovery</h3>
                <div className="text-3xl font-black text-[#2f7b62] mt-2 flex items-baseline gap-2">
                  <span>$0</span>
                  <span className="text-xs text-gray-500 font-normal">Forever Free</span>
                </div>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  For experienced medical travelers who prefer to research accredited hospitals and browse procedure cost estimates independently.
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 space-y-2.5 text-xs text-gray-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span>Search 105+ JCI & NABH accredited hospitals</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span>Compare up to 4 hospitals side-by-side</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span>Browse 145+ indicative procedure packages</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span>Cross-country procedure cost calculator</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <XCircle className="w-4 h-4 text-gray-300 shrink-0" />
                  <span>No dedicated coordinator or visa invitation letters</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectTier('Free')}
              className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-900 rounded-2xl font-bold text-xs border border-gray-200 transition cursor-pointer"
            >
              Start Free Discovery ($0)
            </button>
          </div>

          {/* Tier 2: Assisted Care Coordination (Recommended) */}
          <div className="bg-[#f0fdfa] rounded-3xl border-2 border-[#2f7b62] p-6 sm:p-8 shadow-xl relative flex flex-col justify-between space-y-6">
            <span className="absolute -top-3.5 right-6 bg-[#2f7b62] text-white px-3.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow">
              Most Popular
            </span>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                  Tier 2 · Full Facilitation
                </span>
                <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  Recommended
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-[#0f1b2d]">Assisted Care Coordination</h3>
                <div className="text-3xl font-black text-[#2f7b62] mt-2 flex items-baseline gap-2">
                  <PriceDisplay amountUsd={99} size="xl" className="text-[#2f7b62]" />
                  <span className="text-xs text-gray-500 font-normal">Per Care Journey</span>
                </div>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Our core service: dedicated clinical coordinator, 2–3 itemized hospital quotes within 48h, official visa invitation letters, and airport pickup.
                </p>
              </div>

              <div className="pt-2 border-t border-emerald-200/60 space-y-2.5 text-xs text-gray-800 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>Dedicated Care Coordinator</strong> (Assigned in &lt;2 hours)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>2–3 Itemized Hospital Quotes</strong> (24–48h SLA)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>Official Hospital e-Med Visa Letters</strong> (Patient + 2)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>1 Complimentary Video Teleconsult</strong> with surgeon</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>Private Airport AC Sedan Transfer</strong> on arrival</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                  <span><strong>Local SIM Card & Forex Escort</strong> upon landing</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectTier('Assisted')}
              className="w-full py-3.5 bg-[#2f7b62] hover:bg-[#266450] text-white rounded-2xl font-black text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Select Assisted Care Plan ($99)</span>
            </button>
          </div>

          {/* Tier 3: White-Glove VIP Concierge */}
          <div className="bg-[#0f1b2d] text-white rounded-3xl border border-gray-800 p-6 sm:p-8 shadow-xl flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Tier 3 · Premium VIP
                </span>
                <span className="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-400/30">
                  VIP Luxury
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-white">White-Glove VIP Concierge</h3>
                <div className="text-3xl font-black text-emerald-400 mt-2 flex items-baseline gap-2">
                  <PriceDisplay amountUsd={499} size="xl" className="text-emerald-400" />
                  <span className="text-xs text-gray-400 font-normal">All-Inclusive Journey</span>
                </div>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                  For complex tertiary surgeries requiring expedited multi-board reviews, priority hospital suites, 24/7 bedside accompaniment, and luxury mobility.
                </p>
              </div>

              <div className="pt-2 border-t border-gray-800 space-y-2.5 text-xs text-gray-300 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Everything in Assisted Care</strong> + Premium VIP Upgrades</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>24h Expedited RFQs</strong> across top 5 hospitals</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Priority Tarmac / VIP Terminal SUV Pickup</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Dedicated 24/7 Bedside Care Companion</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>5-Star Serviced Recovery Suite Booking</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Unlimited 90-Day Telemedicine Reviews</strong></span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectTier('Concierge')}
              className="w-full py-3.5 bg-white hover:bg-emerald-50 text-[#0f1b2d] rounded-2xl font-black text-xs sm:text-sm transition shadow-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#2f7b62]" />
              <span>Select VIP Concierge Plan ($499)</span>
            </button>
          </div>
        </div>

        {/* 12-Deliverable Detailed Comparison Matrix Table */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Transparent Comparison Matrix
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
              12 Concrete Deliverables Across All 3 Care Tiers
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Zero commission kickbacks. In strict compliance with Indian Medical Council Regulations 2002, our coordination fees cover professional administrative logistics only.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="py-4 px-4 font-black text-gray-900 w-2/5">Deliverable & Service</th>
                  <th className="py-4 px-4 font-black text-center text-gray-700 bg-gray-50/50 rounded-t-xl w-1/5">
                    Self-Serve ($0)
                  </th>
                  <th className="py-4 px-4 font-black text-center text-[#2f7b62] bg-[#f0fdfa] rounded-t-xl w-1/5">
                    Assisted Care ($99)
                  </th>
                  <th className="py-4 px-4 font-black text-center text-[#0f1b2d] bg-gray-100/70 rounded-t-xl w-1/5">
                    VIP Concierge ($499)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {DELIVERABLES.map((deliv, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/50 transition">
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="font-extrabold text-gray-900 text-xs sm:text-sm">{deliv.name}</div>
                      <div className="text-[11px] text-gray-500">{deliv.tooltip}</div>
                    </td>

                    {/* Self-Serve */}
                    <td className="py-3.5 px-4 text-center bg-gray-50/30">
                      {typeof deliv.selfServe === 'string' ? (
                        <span className="font-semibold text-gray-700">{deliv.selfServe}</span>
                      ) : deliv.selfServe ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </td>

                    {/* Assisted */}
                    <td className="py-3.5 px-4 text-center bg-[#f0fdfa]/60">
                      {typeof deliv.assisted === 'string' ? (
                        <span className="font-bold text-[#2f7b62]">{deliv.assisted}</span>
                      ) : deliv.assisted ? (
                        <CheckCircle2 className="w-5 h-5 text-[#2f7b62] mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </td>

                    {/* VIP Concierge */}
                    <td className="py-3.5 px-4 text-center bg-gray-100/40">
                      {typeof deliv.vip === 'string' ? (
                        <span className="font-extrabold text-[#0f1b2d]">{deliv.vip}</span>
                      ) : deliv.vip ? (
                        <CheckCircle2 className="w-5 h-5 text-[#0f1b2d] mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-300 mx-auto" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Assurance Guarantee */}
        <div className="bg-[#f0fdfa] rounded-3xl p-6 border border-[#2f7b62]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#2f7b62] text-white flex items-center justify-center font-bold shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-[#0f1b2d]">
                100% Non-Binding Quote Guarantee
              </h4>
              <p className="text-xs text-gray-600">
                You never pay hospital surgical deposits until you personally review and approve your official hospital treatment plan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelectTier('Assisted')}
            className="bg-[#2f7b62] hover:bg-[#266450] text-white px-6 py-2.5 rounded-xl font-bold text-xs transition shadow shrink-0 cursor-pointer"
          >
            Start Your Journey Now →
          </button>
        </div>
      </div>

      {/* Quote Modal */}
      <QuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        defaultTier={selectedTier}
      />
    </>
  );
}
