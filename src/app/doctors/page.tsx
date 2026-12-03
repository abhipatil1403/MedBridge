import { supabaseAdmin } from '@/lib/supabase/admin';
import { DoctorsDirectoryClient } from './doctors-client';
import { ShieldCheck } from 'lucide-react';

export const revalidate = 60;

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialSpecialty = typeof resolvedParams.specialty === 'string' ? resolvedParams.specialty : '';
  const initialCity = typeof resolvedParams.city === 'string' ? resolvedParams.city : '';
  const initialSearch =
    typeof resolvedParams.search === 'string'
      ? resolvedParams.search
      : typeof resolvedParams.q === 'string'
      ? resolvedParams.q
      : '';

  const { data: doctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .order('years_of_experience', { ascending: false });

  return (
    <div className="bg-[#FAFAF9] min-h-screen py-6">
      <div className="container-custom space-y-5">
        {/* Compact Hairline Header */}
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
              Board-Certified Specialist Roster
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Vetted Medical Specialists in India
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {doctors?.length || 104} senior surgeons, cardiologists, and oncologists across JCI &amp; NABH centers.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-3 py-1.5 text-xs text-[#0B5C4C] font-semibold shrink-0">
            <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
            <span>NMC Clause 6.1 Neutral · Factual Credentials</span>
          </div>
        </div>

        <DoctorsDirectoryClient
          initialDoctors={doctors || []}
          initialSpecialty={initialSpecialty}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
