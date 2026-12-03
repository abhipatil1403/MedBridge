'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, PhoneCall, Lock, ArrowUpRight } from 'lucide-react';

export function Footer() {
  const pathname = usePathname();

  const isPortalRoute =
    pathname.startsWith('/patient') ||
    pathname.startsWith('/ops') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/compliance') ||
    pathname.startsWith('/partner') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/portal');

  if (isPortalRoute) {
    return null;
  }

  return (
    <footer className="w-full bg-[#0B1F3A] text-slate-300 border-t border-slate-800/90 py-10">
      <div className="container-custom space-y-8">
        {/* Compact 4-Column Enterprise Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Col 1: Brand + NMC & DPDP Badges */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/medbridge-logo.webp"
                alt="MedBridge India Logo"
                className="w-8 h-8 object-contain shrink-0"
              />
              <span className="font-bold text-sm text-white tracking-tight">
                MedBridge <span className="text-[#14826D]">India</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              Verified JCI &amp; NABH hospital discovery, itemized surgical packages, and visa-to-recovery coordination.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#14826D]/40 bg-[#0B5C4C]/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck strokeWidth={1.35} className="w-3 h-3" />
                NMC Clause 6.1 Neutral
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                <Lock strokeWidth={1.35} className="w-3 h-3 text-[#D99B26]" />
                DPDP Act 2023 Shield
              </span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">Platform Directory</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>
                <Link href="/treatments" className="hover:text-white transition">Surgical Packages</Link>
              </li>
              <li>
                <Link href="/hospitals" className="hover:text-white transition">Accredited Hospitals (105+)</Link>
              </li>
              <li>
                <Link href="/doctors" className="hover:text-white transition">Vetted Specialists (104+)</Link>
              </li>
              <li>
                <Link href="/cost-comparison" className="hover:text-white transition">Cost Comparison Engine</Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white transition">Side-by-Side Matrix</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Hubs, Visa & Portals */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">Hubs &amp; Travel Concierge</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>
                <Link href="/medical-visa" className="hover:text-white transition">Indian e-Medical Visa (M-1 / M-3)</Link>
              </li>
              <li>
                <Link href="/book-flights" className="hover:text-white transition">Medical Flights &amp; Recovery Stays</Link>
              </li>
              <li>
                <Link href="/second-opinion" className="hover:text-white transition">48h Specialist Second Opinion</Link>
              </li>
              <li>
                <Link href="/patient/cases" className="hover:text-white transition">Patient &amp; Family Portal</Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition">Role Workspaces Login</Link>
              </li>
            </ul>
          </div>

          {/* Col 4: 24/7 International Desk Status Indicator */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">24/7 International Desk</h4>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Concierge Online
                </span>
                <span className="text-slate-400">Sub-15m Triage</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <PhoneCall strokeWidth={1.35} className="w-3.5 h-3.5 text-[#14826D]" />
                <span>+91 11 4084 4500</span>
              </div>
              <a
                href="https://wa.me/911140844500"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#0B5C4C] hover:bg-[#14826D] text-white text-[11px] font-semibold transition"
              >
                <span>Open WhatsApp Desk</span>
                <ArrowUpRight strokeWidth={1.35} className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Hairline Bottom Compliance & Copyright Strip */}
        <div className="border-t border-slate-800 pt-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-[11px] text-slate-400">
          <p className="max-w-2xl leading-relaxed">
            <strong className="text-slate-300">NMC Clause 6.1 Compliance:</strong> MedBridge India provides neutral care coordination. Clinical opinions and quotes are issued exclusively by attending hospital specialists.
          </p>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span>&copy; {new Date().getFullYear()} MedBridge India</span>
            <Link href="/privacy-policy" className="hover:text-white transition">Privacy</Link>
            <Link href="/terms-of-service" className="hover:text-white transition">Terms</Link>
            <Link href="/medical-disclaimer" className="hover:text-white transition">Disclaimer</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
