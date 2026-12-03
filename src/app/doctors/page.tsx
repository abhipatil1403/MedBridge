import { supabaseAdmin } from '@/lib/supabase/admin';
import { DoctorsDirectoryClient } from './doctors-client';
import { ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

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
    .neq('compliance', 'BLOCKED').neq('verification', 'Disputed')
    .order('years_of_experience', { ascending: false });

  return (
    <div className="bg-white min-h-screen py-6">
      <div className="container-custom space-y-5">
        <header className="py-8 sm:py-12"><p className="mb-3 text-sm text-[#0B5C4C]">Find your specialist</p><h1 className="text-4xl font-semibold tracking-tight text-[#0B1F3A]">A specialist you can speak to.</h1><p className="mt-4 text-base text-slate-500">Compare experience, credentials and consultation fees.</p></header>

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
