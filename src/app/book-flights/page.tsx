import Link from 'next/link';
import { Metadata } from 'next';
import { TravelBookingEngine } from '@/components/travel-booking-engine';
import {
  Plane,
  Building2,
  ShieldCheck,
  HeartHandshake,
  Clock,
  ArrowRight,
  Accessibility,
  HeartPulse,
  PhoneCall,
  CheckCircle2,
  FileText,
  BadgeAlert,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Compare Medical Flights & Hospital Recovery Stays in India | MedBridge India',
  description: 'Compare lowest-cost flights and hospital-adjacent recovery stays across Indian OTAs (Ixigo, MakeMyTrip, Cleartrip, Goibibo) and Skyscanner. Pre-filled with your medical travel parameters.',
};

export default function BookFlightsPage() {
  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8 max-w-[1360px]">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-gray-900">Home</Link>
          <span>/</span>
          <span className="text-gray-900 font-semibold">Book Flights & Recovery Stays</span>
        </div>

        {/* Hero Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="bg-[#f0fdfa] text-[#2f7b62] text-xs font-bold px-3 py-1 rounded-full border border-[#2f7b62]/20 uppercase tracking-wider flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5" />
              <span>Medical Travel Logistics</span>
            </span>
            <span className="bg-orange-50 text-orange-800 text-xs font-bold px-3 py-1 rounded-full border border-orange-200">
              Indian OTA Direct Rates • No Middleman Markup
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
              Compare Flights & Recovery Stays Across Indian OTAs & Skyscanner
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 max-w-3xl leading-relaxed">
              Medical travelers flying to India often overpay by 25%–40% on generic international portals. We pre-fill your exact hospital destination, dates, and wheelchair/MEDIF requirements directly into India&apos;s leading domestic travel engines (<strong>Ixigo</strong>, <strong>MakeMyTrip</strong>, <strong>Cleartrip</strong>, <strong>Goibibo</strong>) alongside <strong>Skyscanner</strong>.
            </p>
          </div>

          {/* Key Value Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
              <span className="font-semibold text-gray-800">Direct Domestic Rates</span>
            </div>
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 flex items-center gap-2">
              <Accessibility className="w-4 h-4 text-[#2f7b62] shrink-0" />
              <span className="font-semibold text-gray-800">Wheelchair (WCHR) Sync</span>
            </div>
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
              <span className="font-semibold text-gray-800">Hospital-Adjacent Stays</span>
            </div>
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2f7b62] shrink-0" />
              <span className="font-semibold text-gray-800">Free Visa Coordination</span>
            </div>
          </div>
        </div>

        {/* Interactive Booking & Comparison Engine Component */}
        <TravelBookingEngine />

        {/* 3 Medical Travel Logistics Guides */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* Card 1: Indian OTAs */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-sm text-[#0f1b2d]">Why Book via Indian Travel Platforms?</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Platforms like <strong>Ixigo</strong> and <strong>MakeMyTrip</strong> access direct GDS airline allotments and local domestic rates in Indian Rupees. International markups charged by foreign aggregators are eliminated, and Indian airlines (Air India, IndiGo, Vistara) honor special medical date change waivers more readily.
            </p>
          </div>

          {/* Card 2: MEDIF & Oxygen Clearances */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
              <HeartPulse className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-sm text-[#0f1b2d]">Airline MEDIF & Medical Clearance</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              If the patient requires supplemental oxygen, stretcher installation, or has undergone major cardiovascular or neurosurgery within 14 days, our coordinators will help your treating hospital issue an official <strong>Fit-to-Fly Certificate</strong> and submit the airline <strong>MEDIF form</strong> 48 hours before departure.
            </p>
          </div>

          {/* Card 3: Ground Assistance */}
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#2f7b62] flex items-center justify-center font-bold">
              <Accessibility className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-sm text-[#0f1b2d]">Airport Meet & Assist at IGI / CSMIA</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              When you save your flight schedule to your MedBridge Case, our dedicated mobility team coordinates tarmac/aerobridge wheelchair reception, fast-track immigration clearance, baggage handling, and air-conditioned ambulance or executive private vehicle transit directly to your hospital room.
            </p>
          </div>
        </div>

        {/* 24/7 International Desk Banner */}
        <div className="bg-[#0f1b2d] text-white p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Need Help Coordinating Flights or Visa?
              </span>
            </div>
            <h3 className="text-lg font-black text-white">
              Speak with a Senior International Patient Coordinator
            </h3>
            <p className="text-xs text-gray-300">
              Assistance with multi-leg itineraries, medical escorts, hotel agreements, and visa extensions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="https://wa.me/919811122222"
              target="_blank"
              rel="noreferrer"
              className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition"
            >
              <span>WhatsApp Flight Desk (+91 98111 22222)</span>
            </a>
            <Link
              href="/#calculator"
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl font-bold text-xs transition"
            >
              <span>Request Treatment Quote</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
