import { CompareClient } from './compare-client';
import { ShieldCheck } from 'lucide-react';

export default function ComparePage() {
  return (
    <div className="bg-[#FAFAF9] min-h-screen py-6">
      <div className="container-custom space-y-5">
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
              4-Way Comparison Matrix
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Hospital &amp; Specialist Comparator
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare up to 4 accredited providers across 10 objective clinical, accreditation, and package cost metrics.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-3 py-1.5 text-xs text-[#0B5C4C] font-semibold shrink-0">
            <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
            <span>NMC Clause 6.1 Unbiased Matrix</span>
          </div>
        </div>

        <CompareClient />
      </div>
    </div>
  );
}
