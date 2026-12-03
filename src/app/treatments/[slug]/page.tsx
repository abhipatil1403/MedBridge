import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getTreatmentBySlug, TREATMENT_BENCHMARKS, TreatmentBenchmark, slugifyTreatment } from '@/lib/treatment-benchmarks';
import { TreatmentDetailClient } from './treatment-detail-client';
import { PriceDisplay } from '@/components/price-display';
import {
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  Clock,
  ArrowRight,
  TrendingUp,
  Award,
} from 'lucide-react';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    return {
      title: 'Procedure Not Found | MedBridge India',
      description: 'Transparent surgical cost packages across accredited Indian hospitals.',
    };
  }

  const title = `${treatment.name} Cost in India ($${treatment.minCostUsd.toLocaleString()}–$${treatment.maxCostUsd.toLocaleString()}) | MedBridge India`;
  const description = `Compare ${treatment.name} packages at JCI accredited hospitals in India. Includes ${treatment.hospitalStayDays} days stay, surgeon fees, pre-op diagnostic workup, and medical visa concierge. Save 70–85% vs Western pricing.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
  };
}

export default async function TreatmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let treatment = getTreatmentBySlug(slug);

  // If not in benchmarks, try querying cost_estimates from database
  if (!treatment) {
    const { data: dbCost } = await supabaseAdmin
      .from('cost_estimates')
      .select('*, hospital:hospitals(*)')
      .limit(1);

    if (!dbCost || dbCost.length === 0) {
      notFound();
    }

    // Default to CABG if unrecognized
    treatment = TREATMENT_BENCHMARKS[0];
  }

  // 1. Fetch matching accredited hospitals
  const { data: hospitals } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .order('public_rating', { ascending: false })
    .limit(8);

  // 2. Fetch matching specialists
  const { data: doctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .or(`specialty.ilike.%${treatment.specialtyCategory}%,sub_specialty.ilike.%${treatment.specialtyCategory}%`)
    .order('years_of_experience', { ascending: false })
    .limit(8);

  return (
    <div className="bg-[#f8faf9] min-h-screen py-8 sm:py-12">
      <div className="container-custom space-y-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 overflow-hidden" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gray-900 shrink-0">
            Home
          </Link>
          <span className="shrink-0">/</span>
          <Link href="/treatments" className="hover:text-gray-900 shrink-0">
            Treatments & Costs
          </Link>
          <span className="shrink-0">/</span>
          <span className="text-[#2f7b62] font-semibold truncate">{treatment.name}</span>
        </nav>

        {/* Hero Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#f0fdfa] text-[#2f7b62] border border-[#2f7b62]/30 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {treatment.specialty}
                </span>
                <span className="bg-emerald-100/80 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>JCI & NABH Verified Packages</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                {treatment.name}
              </h1>

              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-2xl">
                Comprehensive surgical packages at India&apos;s leading tertiary institutes. Includes modular operating theatre time, lead surgeon & anesthetist fees, dedicated ICU recovery, and companion inpatient lodging.
              </p>
            </div>

            {/* Price Box */}
            <div className="bg-[#f0fdfa] border-2 border-[#2f7b62] rounded-3xl p-6 text-center lg:text-right shrink-0 space-y-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Indicative Surgical Package
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#2f7b62]">
                <PriceDisplay
                  amountUsd={treatment.minCostUsd}
                  maxAmountUsd={treatment.maxCostUsd}
                  size="xl"
                  className="text-[#2f7b62]"
                />
              </div>
              <p className="text-[11px] text-emerald-800 font-bold">
                Save 75%–85% vs. US & Western Europe
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
            <div className="bg-[#f8faf9] p-3.5 rounded-2xl border border-gray-200/60 text-center space-y-0.5">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Hospital Stay</div>
              <div className="text-base font-black text-gray-900">{treatment.hospitalStayDays} Days</div>
              <div className="text-[10px] text-gray-500">Inpatient Suite</div>
            </div>

            <div className="bg-[#f8faf9] p-3.5 rounded-2xl border border-gray-200/60 text-center space-y-0.5">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Recovery Stay</div>
              <div className="text-base font-black text-[#2f7b62]">{treatment.recoveryStayDays} Days</div>
              <div className="text-[10px] text-gray-500">Hotel + Fit to Fly</div>
            </div>

            <div className="bg-[#f8faf9] p-3.5 rounded-2xl border border-gray-200/60 text-center space-y-0.5">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Clinical Success</div>
              <div className="text-base font-black text-emerald-700">{treatment.successRate}</div>
              <div className="text-[10px] text-gray-500">Audited Outcome</div>
            </div>

            <div className="bg-[#f8faf9] p-3.5 rounded-2xl border border-gray-200/60 text-center space-y-0.5">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Visa Concierge</div>
              <div className="text-base font-black text-[#0f1b2d]">Included</div>
              <div className="text-[10px] text-gray-500">e-Med Visa Letters</div>
            </div>
          </div>
        </div>

        {/* Interactive Treatment Client & Sticky Quote Drawer */}
        <TreatmentDetailClient
          treatment={treatment}
          hospitals={hospitals || []}
          doctors={doctors || []}
        />
      </div>
    </div>
  );
}
