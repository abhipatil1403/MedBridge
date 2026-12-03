import Link from 'next/link';
import {
  Building2,
  Stethoscope,
  Calculator,
  ArrowRight,
  ShieldCheck,
  Compass,
  Home,
  PhoneCall,
  Search,
} from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f8faf9] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto w-full space-y-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f0fdfa] border border-[#2f7b62]/30 text-[#2f7b62] text-xs font-bold uppercase tracking-wider">
          <Compass className="w-3.5 h-3.5 text-[#2f7b62]" />
          <span>404 · Page Not Found</span>
        </div>

        {/* Hero Heading */}
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0f1b2d] tracking-tight">
            Looking for Healthcare Discovery or Care Coordination?
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-xl mx-auto leading-relaxed">
            The link you clicked may have moved or is temporarily unavailable. Explore our accredited hospitals, top medical specialists, or side-by-side surgical cost comparison.
          </p>
        </div>

        {/* 4 Quick Action Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-4">
          <Link
            href="/hospitals"
            className="group p-5 bg-white rounded-2xl border border-gray-200 hover:border-[#2f7b62] hover:shadow-md transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#f0fdfa] text-[#2f7b62] flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f1b2d] group-hover:text-[#2f7b62] transition">
                Accredited Hospitals
              </h3>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#2f7b62] group-hover:translate-x-1 transition" />
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Explore 105+ JCI & NABH accredited tertiary hospitals across Delhi, Mumbai, Chennai, and Bangalore.
            </p>
          </Link>

          <Link
            href="/doctors"
            className="group p-5 bg-white rounded-2xl border border-gray-200 hover:border-[#2f7b62] hover:shadow-md transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f1b2d] group-hover:text-blue-700 transition">
                Leading Specialists
              </h3>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-700 group-hover:translate-x-1 transition" />
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Consult board-certified surgeons and oncologists. Book video second opinions or schedule reviews.
            </p>
          </Link>

          <Link
            href="/cost-comparison"
            className="group p-5 bg-white rounded-2xl border border-gray-200 hover:border-emerald-600 hover:shadow-md transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f1b2d] group-hover:text-emerald-700 transition">
                Cost Comparison Engine
              </h3>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-1 transition" />
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Compare procedure packages side-by-side between India and the USA, UK, UAE, Singapore, or Thailand.
            </p>
          </Link>

          <Link
            href="/treatments"
            className="group p-5 bg-white rounded-2xl border border-gray-200 hover:border-[#2f7b62] hover:shadow-md transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Search className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f1b2d] group-hover:text-[#2f7b62] transition">
                Treatments & Surgeries
              </h3>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#2f7b62] group-hover:translate-x-1 transition" />
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Browse CABG, robotic knee replacement, living donor organ transplants, spine fusion, and IVF packages.
            </p>
          </Link>
        </div>

        {/* Primary CTA & Back to Home */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#2f7b62] hover:bg-[#266450] text-white text-xs font-bold rounded-xl shadow transition"
          >
            <Home className="w-4 h-4" />
            <span>Return to Homepage</span>
          </Link>

          <Link
            href="/#calculator"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-gray-50 text-[#0f1b2d] border border-gray-200 text-xs font-bold rounded-xl transition"
          >
            <span>Request Free Treatment Plan</span>
          </Link>
        </div>

        {/* International 24/7 Desk */}
        <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1.5 font-medium text-gray-700">
            <PhoneCall className="w-3.5 h-3.5 text-[#2f7b62]" />
            24/7 International Desk: <strong>+91 11 4084 4500</strong>
          </span>
          <span>·</span>
          <span>WhatsApp: <strong className="text-emerald-700">+91 98111 22222</strong></span>
          <span>·</span>
          <span className="text-gray-400">Emergency in India: Dial 112</span>
        </div>
      </div>
    </div>
  );
}
