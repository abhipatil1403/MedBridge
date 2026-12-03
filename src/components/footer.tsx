'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Stethoscope, ShieldCheck, HeartHandshake, PhoneCall, Globe2 } from 'lucide-react';

export function Footer() {
  const pathname = usePathname();

  // On portal routes (Patient, Ops, Provider, Compliance, Partner, Admin), hide public marketing footer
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
    <footer className="w-full bg-[#0f1b2d] text-gray-300 pt-14 pb-12 border-t border-gray-800">
      <div className="container-custom">
        {/* 6-Column SEO & Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-12">
          {/* Column 1: Brand & Mission */}
          <div className="space-y-3.5 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] flex items-center justify-center text-white font-bold">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <span className="font-extrabold text-base text-white">MedBridge </span>
                <span className="font-extrabold text-base text-emerald-400">India</span>
              </div>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              Transparent JCI & NABH hospital discovery, non-binding surgical cost packages, and medical visa concierge across India.
            </p>
            <div className="text-[11px] text-emerald-400 font-semibold bg-emerald-950/40 p-2 rounded-lg border border-emerald-800/50 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Verified Clinical Quality Benchmarks</span>
            </div>
          </div>

          {/* Column 2: Specialties & Treatments */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Top Treatments</h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <Link href="/treatments?q=CABG" className="hover:text-emerald-400 transition">CABG Heart Bypass</Link>
              </li>
              <li>
                <Link href="/treatments?q=Knee" className="hover:text-emerald-400 transition">Robotic Knee Replacement</Link>
              </li>
              <li>
                <Link href="/treatments?q=Liver" className="hover:text-emerald-400 transition">Liver Transplantation</Link>
              </li>
              <li>
                <Link href="/treatments?q=Spine" className="hover:text-emerald-400 transition">Spine Fusion Surgery</Link>
              </li>
              <li>
                <Link href="/treatments?q=Brain" className="hover:text-emerald-400 transition">Brain Tumor Microsurgery</Link>
              </li>
              <li>
                <Link href="/treatments?q=IVF" className="hover:text-emerald-400 transition">IVF with ICSI Packages</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Medical Tourism Hubs */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Hospital Hubs</h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <Link href="/city/delhi-ncr" className="hover:text-emerald-400 transition">Delhi NCR Hub</Link>
              </li>
              <li>
                <Link href="/city/mumbai" className="hover:text-emerald-400 transition">Mumbai Super-Speciality</Link>
              </li>
              <li>
                <Link href="/city/chennai" className="hover:text-emerald-400 transition">Chennai Heart & Ortho</Link>
              </li>
              <li>
                <Link href="/city/bangalore" className="hover:text-emerald-400 transition">Bangalore Tech & Oncology</Link>
              </li>
              <li>
                <Link href="/city/hyderabad" className="hover:text-emerald-400 transition">Hyderabad Transplant Centers</Link>
              </li>
              <li>
                <Link href="/city/gurgaon" className="hover:text-emerald-400 transition">Gurgaon Medical City</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Patient Tools & Comparison */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Patient Tools</h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <Link href="/care-packages" className="hover:text-emerald-400 transition">Care Packages Matrix ($0 / $99 / $499)</Link>
              </li>
              <li>
                <Link href="/cost-comparison" className="hover:text-emerald-400 transition">Cost Comparison Engine</Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-emerald-400 transition">Compare Hospitals (105+)</Link>
              </li>
              <li>
                <Link href="/book-flights" className="hover:text-emerald-400 transition">Book Flights & Hotel Stays</Link>
              </li>
              <li>
                <Link href="/medical-visa" className="hover:text-emerald-400 transition">Medical Visa (e-Med) Guide</Link>
              </li>
              <li>
                <Link href="/patient/cases" className="hover:text-emerald-400 transition">Patient & Family Portal</Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Accreditation & Standards */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">Quality & Standards</h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li>
                <span className="text-gray-300 font-medium">JCI Accredited Hospitals</span>
              </li>
              <li>
                <span className="text-gray-300 font-medium">NABH Certified Facilities</span>
              </li>
              <li>
                <span className="text-gray-300 font-medium">IMC Ethics Regulations 2002</span>
              </li>
              <li>
                <span className="text-gray-300 font-medium">Indian DPDP Act 2023 Shield</span>
              </li>
              <li>
                <span className="text-gray-300 font-medium">NHA ABDM Aligned Data</span>
              </li>
            </ul>
          </div>

          {/* Column 6: 24/7 International Care Desk */}
          <div className="space-y-3">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider">24/7 Care Desk</h4>
            <div className="space-y-2 text-xs text-gray-400">
              <div className="flex items-center gap-1.5 text-white font-medium">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span>+91 11 4084 4500</span>
              </div>
              <p className="text-[11px] text-gray-400">
                Toll-free international concierge for GCC, Africa, CIS & SAARC patients.
              </p>
              <div className="pt-2">
                <a
                  href="https://wa.me/911140844500"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition"
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  <span>WhatsApp Care Concierge</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Regulatory Neutrality Notice & Copyright Bar */}
        <div className="border-t border-gray-800 pt-6 pb-2 text-xs text-slate-400 space-y-4">
          <p className="text-[11px] leading-relaxed text-slate-400 max-w-4xl mx-auto text-center">
            <strong className="text-slate-300">Medical Facilitation & Neutrality Notice:</strong> MedBridge India is an independent healthcare facilitator operating in compliance with IMC Ethics Regulations 2002 (Clause 6.1). All medical evaluations, surgical treatment plans, and diagnostic assessments are formulated exclusively by board-certified attending specialists at accredited hospitals.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-gray-800/80 gap-2">
            <div>
              &copy; {new Date().getFullYear()} MedBridge India. All rights reserved.
            </div>
            <div className="flex items-center gap-4">
              <Link href="/privacy-policy" className="hover:text-emerald-400 transition">DPDP Privacy Policy</Link>
              <span>&bull;</span>
              <Link href="/terms-of-service" className="hover:text-emerald-400 transition">Terms of Service</Link>
              <span>&bull;</span>
              <Link href="/medical-disclaimer" className="hover:text-emerald-400 transition">Medical Disclaimer</Link>
              <span>&bull;</span>
              <Link href="/compliance" className="hover:text-emerald-400 transition">Ethics Workbench</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
