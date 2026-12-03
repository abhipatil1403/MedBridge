import { supabaseAdmin } from '@/lib/supabase/admin';
import { DoctorsDirectoryClient } from './doctors-client';

export const revalidate = 60;

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialSpecialty = typeof resolvedParams.specialty === 'string' ? resolvedParams.specialty : '';
  const initialCity = typeof resolvedParams.city === 'string' ? resolvedParams.city : '';
  const initialSearch = typeof resolvedParams.q === 'string' ? resolvedParams.q : '';

  // Fetch all 104 doctors from live Supabase
  const { data: doctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .order('years_of_experience', { ascending: false });

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Board-Certified Specialist Network
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-[#0f1b2d] tracking-tight">
                Vetted Medical Specialists in India
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl">
                Browse 104+ senior surgeons, interventional cardiologists, and oncologists affiliated with top JCI & NABH hospitals. All credentials verified under Indian Medical Ethics Regulations 2002.
              </p>
            </div>

            <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 px-3 py-2 rounded-xl text-xs text-[#2f7b62] font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2f7b62] animate-ping" />
              <span>Strict Factual Credentials Only · No Superlative Bias</span>
            </div>
          </div>
        </div>

        {/* Client Directory Component with Multi-Facet Filtering */}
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
