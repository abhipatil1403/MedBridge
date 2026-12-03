import { supabaseAdmin } from '@/lib/supabase/admin';
import { HospitalsDirectoryClient } from './hospitals-client';

export const revalidate = 60;

export default async function HospitalsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialCity = typeof resolvedParams.city === 'string' ? resolvedParams.city : '';
  const initialSearch = typeof resolvedParams.q === 'string' ? resolvedParams.q : '';

  // Fetch all 105 hospitals from live Supabase
  const { data: hospitals } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .order('public_rating', { ascending: false });

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Verified Healthcare Directory
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                Accredited Hospitals in India
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
                Explore 105+ internationally accredited tertiary care hospitals across Delhi NCR, Mumbai, Chennai, Bangalore, and Hyderabad. Filter by JCI and NABH standards.
              </p>
            </div>

            <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 px-3 py-2 rounded-xl text-xs text-[#2f7b62] font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2f7b62] animate-ping" />
              <span>Commercial Firewall Active · 0% Ranking Bias</span>
            </div>
          </div>
        </div>

        {/* Client Directory Component with Live Filtering & Add-to-Compare */}
        <HospitalsDirectoryClient
          initialHospitals={hospitals || []}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
