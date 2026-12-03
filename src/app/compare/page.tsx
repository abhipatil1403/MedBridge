import { CompareClient } from './compare-client';

export default function ComparePage() {
  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Commercial Firewall Protected
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                Side-by-Side Hospital & Specialist Comparator
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
                Compare up to 4 accredited healthcare providers across objective metrics: JCI/NABH standards, bed capacities, patient reviews, and indicative surgical packages.
              </p>
            </div>

            <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 px-3 py-2 rounded-xl text-xs text-[#2f7b62] font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2f7b62]" />
              <span>100% Unbiased Clinical & Accreditation Metrics</span>
            </div>
          </div>
        </div>

        <CompareClient />
      </div>
    </div>
  );
}
