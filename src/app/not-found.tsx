import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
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
} from "@/components/ui-icons";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto w-full space-y-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[#0B5C4C] text-xs font-medium uppercase tracking-wider border-t border-slate-200/80">
          <Compass strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
          <span><UiCopy value="404 · Page Not Found"/></span>
        </div>

        {/* Hero Heading */}
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium text-[#0B1F3A] tracking-tight">
            <UiCopy value="Looking for Healthcare Discovery or Care Coordination?"/>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            <UiCopy value="The link you clicked may have moved or is temporarily unavailable. Explore our accredited hospitals, top medical specialists, or side-by-side surgical cost comparison."/>
          </p>
        </div>

        {/* 4 Quick Action Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-4">
          <Link
            href="/hospitals"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-[#0B5C4C] hover:shadow-sm transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-[#f0fdfa] text-[#0B5C4C] flex items-center justify-center font-medium group-hover:scale-105 transition-transform">
              <Building2 strokeWidth={1.35} className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-[#0B1F3A] group-hover:text-[#0B5C4C] transition">
                <UiCopy value="Accredited Hospitals"/>
              </h3>
              <ArrowRight
                strokeWidth={1.35}
                className="w-4 h-4 text-slate-400 group-hover:text-[#0B5C4C] group-hover:translate-x-1 transition"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Explore 105+ JCI & NABH accredited tertiary hospitals across
              Delhi, Mumbai, Chennai, and Bangalore.
            </p>
          </Link>

          <Link
            href="/doctors"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-[#0B5C4C] hover:shadow-sm transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-medium group-hover:scale-105 transition-transform">
              <Stethoscope strokeWidth={1.35} className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-[#0B1F3A] group-hover:text-blue-700 transition">
                <UiCopy value="Leading Specialists"/>
              </h3>
              <ArrowRight
                strokeWidth={1.35}
                className="w-4 h-4 text-slate-400 group-hover:text-blue-700 group-hover:translate-x-1 transition"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              <UiCopy value="Consult board-certified surgeons and oncologists. Book video second opinions or schedule reviews."/>
            </p>
          </Link>

          <Link
            href="/cost-comparison"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-600 hover:shadow-sm transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-medium group-hover:scale-105 transition-transform">
              <Calculator strokeWidth={1.35} className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-[#0B1F3A] group-hover:text-emerald-700 transition">
                <UiCopy value="Cost Comparison Engine"/>
              </h3>
              <ArrowRight
                strokeWidth={1.35}
                className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-1 transition"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              <UiCopy value="Compare procedure packages side-by-side between India and the USA, UK, UAE, Singapore, or Thailand."/>
            </p>
          </Link>

          <Link
            href="/treatments"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-[#0B5C4C] hover:shadow-sm transition space-y-2 block"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-medium group-hover:scale-105 transition-transform">
              <Search strokeWidth={1.35} className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm text-[#0B1F3A] group-hover:text-[#0B5C4C] transition">
                Treatments & Surgeries
              </h3>
              <ArrowRight
                strokeWidth={1.35}
                className="w-4 h-4 text-slate-400 group-hover:text-[#0B5C4C] group-hover:translate-x-1 transition"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              <UiCopy value="Browse CABG, robotic knee replacement, living donor organ transplants, spine fusion, and IVF packages."/>
            </p>
          </Link>
        </div>

        {/* Primary CTA & Back to Home */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white text-xs font-medium rounded-xl shadow transition"
          >
            <Home strokeWidth={1.35} className="w-4 h-4" />
            <span><UiCopy value="Return to Homepage"/></span>
          </Link>

          <Link
            href="/#calculator"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 text-[#0B1F3A] border border-slate-200/80 text-xs font-medium rounded-xl transition"
          >
            <span><UiCopy value="Request Free Treatment Plan"/></span>
          </Link>
        </div>

        {/* International 24/7 Desk */}
        <div className="pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <PhoneCall
              strokeWidth={1.35}
              className="w-3.5 h-3.5 text-[#0B5C4C]"
            />
            <Link href="/workspace/support">
              Open Support &amp; resolutions
            </Link>
          </span>
          <span>·</span>
          <span className="text-slate-400"><UiCopy value="Emergency in India: Dial 112"/></span>
        </div>
      </div>
    </div>
  );
}
