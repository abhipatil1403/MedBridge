import Link from 'next/link';
import { Metadata } from 'next';
import { TravelBookingEngine } from '@/components/travel-booking-engine';
import { SmartMedicalImage } from '@/components/smart-image';
import {
  Plane,
  Building2,
  ShieldCheck,
  Accessibility,
  HeartPulse,
  PhoneCall,
  CheckCircle2,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Compare Medical Flights & Hospital Recovery Stays in India | MedBridge India',
  description:
    'Compare lowest-cost flights and hospital-adjacent recovery stays across Indian OTAs (Ixigo, MakeMyTrip, Cleartrip, Goibibo) and Skyscanner.',
};

export default function BookFlightsPage() {
  return (
    <div className="bg-[#FAFAF9] min-h-screen py-6">
      <div className="container-custom space-y-5">
        {/* Compact Hero Strip with Bespoke Concierge Image */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                <Plane strokeWidth={1.35} className="w-3.5 h-3.5" />
                Medical Travel Logistics
              </span>
              <span className="inline-flex items-center rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#9A6B11]">
                Ixigo • MakeMyTrip • Cleartrip • Goibibo • Skyscanner
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Medical Flights &amp; Hospital-Adjacent Recovery Stays
            </h1>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Pre-fill your hospital hub, travel dates, and wheelchair/MEDIF needs directly into Indian domestic OTAs and Skyscanner with zero markup.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] px-2.5 py-1.5 flex items-center gap-1.5 font-medium text-[#0B1F3A]">
                <CheckCircle2 strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
                <span>Direct Domestic Rates</span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] px-2.5 py-1.5 flex items-center gap-1.5 font-medium text-[#0B1F3A]">
                <Accessibility strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
                <span>Wheelchair (WCHR)</span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] px-2.5 py-1.5 flex items-center gap-1.5 font-medium text-[#0B1F3A]">
                <Building2 strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
                <span>Near-Hospital Hotels</span>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFAF9] px-2.5 py-1.5 flex items-center gap-1.5 font-medium text-[#0B1F3A]">
                <ShieldCheck strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
                <span>MEDIF &amp; Visa Sync</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <SmartMedicalImage
              src="/images/concierge-arrival.jpg"
              fallbackSrc="/images/concierge-arrival.jpg"
              alt="Delhi Airport Medical Concierge Arrival"
              entityType="scene"
              aspectRatio="16/10"
              wrapperClassName="rounded-xl"
            />
          </div>
        </div>

        {/* Interactive Flight & Stay Deep-Link Engine */}
        <TravelBookingEngine />

        {/* Compact 3-Col Logistics Advisory + Desk CTA */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
              <ShieldCheck strokeWidth={1.35} className="w-4 h-4 text-[#D99B26]" />
              <span>Indian OTA Direct Pricing</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Access local GDS allotments on Ixigo, MakeMyTrip, Cleartrip &amp; Goibibo without international markup.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
              <HeartPulse strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
              <span>MEDIF &amp; Fit-to-Fly Clearance</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Coordinators prepare hospital Fit-to-Fly certificates and airline MEDIF oxygen clearances 48h pre-flight.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-[#0B1F3A] text-white p-4 flex flex-col justify-between space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <PhoneCall strokeWidth={1.35} className="w-4 h-4" />
              <span>24/7 Flight &amp; Tarmac Desk</span>
            </div>
            <p className="text-[11px] text-slate-300">
              Need stretcher, ambulance tarmac pickup, or companion visa help?
            </p>
            <div className="flex items-center gap-2">
              <a
                href="https://wa.me/919811122222"
                target="_blank"
                rel="noreferrer"
                className="bg-[#0B5C4C] hover:bg-[#14826D] text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold"
              >
                WhatsApp Desk
              </a>
              <Link
                href="/medical-visa"
                className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold"
              >
                e-Med Visa Guide
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
