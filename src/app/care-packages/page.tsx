import Link from 'next/link';
import { Metadata } from 'next';
import { CarePackagesClient } from './care-packages-client';
import { ShieldCheck, Sparkles, HeartHandshake, PhoneCall } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Care Packages & Service Tiers | MedBridge India',
  description:
    'Compare our transparent medical facilitation tiers: Self-Serve Discovery ($0), Dedicated Assisted Care ($99), and White-Glove VIP Concierge ($499). Hospital quotes, official visa letters, airport pickup, and dedicated coordinators.',
};

export default function CarePackagesPage() {
  return (
    <div className="bg-[#f8faf9] min-h-screen py-8 sm:py-12">
      <div className="container-custom space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-gray-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gray-900">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#2f7b62] font-semibold">Care Packages & Service Tiers</span>
        </nav>

        {/* Hero Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="bg-[#f0fdfa] text-[#2f7b62] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-[#2f7b62]/30">
                Transparent Facilitation Architecture
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                Choose Your Medical Travel Experience
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Whether you prefer independent self-serve hospital discovery or all-inclusive white-glove bedside assistance, MedBridge India delivers clear, predictable pricing with zero commission kickbacks.
              </p>
            </div>

            <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 p-5 rounded-2xl space-y-2 text-xs shrink-0 max-w-xs">
              <div className="flex items-center gap-2 text-[#2f7b62] font-bold">
                <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
                <span>IMC Regulations 2002 Aligned</span>
              </div>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                We charge fixed coordination fees for administrative logistics and never take surgical referral cuts from hospitals or doctors.
              </p>
            </div>
          </div>
        </div>

        {/* Client Interactive Matrix & Plan Selection */}
        <CarePackagesClient />
      </div>
    </div>
  );
}
