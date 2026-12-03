import { supabaseAdmin } from '@/lib/supabase/admin';
import { HospitalsDirectoryClient } from './hospitals-client';
import { ShieldCheck } from 'lucide-react';

export const revalidate = 60;

export default async function HospitalsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialCity = typeof resolvedParams.city === 'string' ? resolvedParams.city : '';
  const initialSearch =
    typeof resolvedParams.search === 'string'
      ? resolvedParams.search
      : typeof resolvedParams.q === 'string'
      ? resolvedParams.q
      : '';

  const { data: hospitals } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .order('public_rating', { ascending: false });

  return (
    <div className="bg-[#FAFAF9] min-h-screen py-6">
      <div className="container-custom space-y-5">
        {/* Compact Hairline Header */}
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
              Verified Healthcare Registry
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Accredited Hospitals in India
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {hospitals?.length || 105} JCI &amp; NABH accredited tertiary hospitals across Delhi NCR, Mumbai, Chennai, Bangalore, and Hyderabad.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-3 py-1.5 text-xs text-[#0B5C4C] font-semibold shrink-0">
            <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
            <span>NMC Clause 6.1 Neutral · 0% Paid Ranking</span>
          </div>
        </div>

        <HospitalsDirectoryClient
          initialHospitals={hospitals || []}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
