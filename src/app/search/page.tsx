import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { PriceDisplay } from '@/components/price-display';
import { SafeImage } from '@/components/safe-image';
import {
  Search,
  Building2,
  UserSquare2,
  DollarSign,
  Star,
  MapPin,
  Award,
  ArrowRight,
  Sparkles,
  Bed,
} from 'lucide-react';

export const revalidate = 60;

const DEFAULT_HOSP_IMG = 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=600';
const DEFAULT_DOC_IMG = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export default async function SearchResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const { q = '', tab = 'all' } = await searchParams;
  const pattern = `%${q.trim()}%`;

  const [hospitalsRes, doctorsRes, treatmentsRes] = await Promise.all([
    q.trim()
      ? supabaseAdmin
          .from('hospitals')
          .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url')
          .or(`name.ilike.${pattern},city.ilike.${pattern},summary.ilike.${pattern}`)
          .limit(12)
      : supabaseAdmin
          .from('hospitals')
          .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url')
          .limit(6),

    q.trim()
      ? supabaseAdmin
          .from('doctors')
          .select('id, full_name, slug, specialty, city, hospital_affiliation_name, teleconsult_fee_usd, image_url, public_rating, qualifications')
          .or(`full_name.ilike.${pattern},specialty.ilike.${pattern},city.ilike.${pattern}`)
          .limit(12)
      : supabaseAdmin
          .from('doctors')
          .select('id, full_name, slug, specialty, city, hospital_affiliation_name, teleconsult_fee_usd, image_url, public_rating, qualifications')
          .limit(6),

    q.trim()
      ? supabaseAdmin
          .from('cost_estimates')
          .select('id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, hospital:hospitals(name, city, slug)')
          .or(`treatment_name.ilike.${pattern},specialty_name.ilike.${pattern}`)
          .limit(12)
      : supabaseAdmin
          .from('cost_estimates')
          .select('id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, hospital:hospitals(name, city, slug)')
          .limit(6),
  ]);

  const hospitals = hospitalsRes.data || [];
  const doctors = doctorsRes.data || [];
  const treatments = treatmentsRes.data || [];
  const totalCount = hospitals.length + doctors.length + treatments.length;

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10">
      <div className="container-custom space-y-8">
        {/* Header Search Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Global Directory Search
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight mt-1">
                {q ? `Search Results for "${q}"` : 'Explore Healthcare Directory'}
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Found {totalCount} matching accredited hospitals, senior specialists, and surgical packages.
              </p>
            </div>

            <form action="/search" method="GET" className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Search procedure, doctor, hospital..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-full text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              />
            </form>
          </div>

          {/* Tab Filter Pills */}
          <div className="flex items-center gap-2 border-t border-gray-100 pt-3 overflow-x-auto text-xs font-semibold">
            <Link
              href={`/search?q=${encodeURIComponent(q)}&tab=all`}
              className={`px-4 py-2 rounded-full transition ${
                tab === 'all'
                  ? 'bg-[#2f7b62] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All Matches ({totalCount})
            </Link>
            <Link
              href={`/search?q=${encodeURIComponent(q)}&tab=treatments`}
              className={`px-4 py-2 rounded-full transition ${
                tab === 'treatments'
                  ? 'bg-[#2f7b62] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Treatments ({treatments.length})
            </Link>
            <Link
              href={`/search?q=${encodeURIComponent(q)}&tab=hospitals`}
              className={`px-4 py-2 rounded-full transition ${
                tab === 'hospitals'
                  ? 'bg-[#2f7b62] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Hospitals ({hospitals.length})
            </Link>
            <Link
              href={`/search?q=${encodeURIComponent(q)}&tab=doctors`}
              className={`px-4 py-2 rounded-full transition ${
                tab === 'doctors'
                  ? 'bg-[#2f7b62] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Specialists ({doctors.length})
            </Link>
          </div>
        </div>

        {/* RESULTS SECTIONS */}
        <div className="space-y-10">
          {/* Treatments Section */}
          {(tab === 'all' || tab === 'treatments') && treatments.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0f1b2d] flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#2f7b62]" />
                  <span>Surgical & Treatment Packages ({treatments.length})</span>
                </h2>
                <Link href="/treatments" className="text-xs text-[#2f7b62] font-bold hover:underline">
                  View all treatments →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {treatments.map((t: any) => (
                  <div
                    key={t.id}
                    className="bg-white p-5 rounded-3xl border border-gray-200 shadow-xs space-y-3 text-xs hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between">
                      <span className="bg-[#f0fdfa] text-[#2f7b62] font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-[#2f7b62]/20">
                        {t.specialty_name}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {t.hospital_stay_days || 5} Days Inpatient
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-sm text-gray-900">{t.treatment_name}</h3>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        Provider: {t.hospital?.name || 'Accredited Hospital'} ({t.hospital?.city || 'India'})
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-medium">Package Range:</span>
                        <PriceDisplay amount={t.min_cost_usd} maxAmount={t.max_cost_usd} className="font-black text-[#2f7b62] text-sm" />
                      </div>
                      <Link
                        href={`/treatments?q=${encodeURIComponent(t.treatment_name)}`}
                        className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3 py-1.5 rounded-xl font-bold text-[11px] transition shadow-2xs"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hospitals Section */}
          {(tab === 'all' || tab === 'hospitals') && hospitals.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0f1b2d] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#2f7b62]" />
                  <span>Accredited Hospitals ({hospitals.length})</span>
                </h2>
                <Link href="/hospitals" className="text-xs text-[#2f7b62] font-bold hover:underline">
                  View all hospitals →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {hospitals.map((h: any) => (
                  <div
                    key={h.id}
                    className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div className="relative h-44 bg-gray-100">
                      <SafeImage
                        src={h.image_url || DEFAULT_HOSP_IMG}
                        fallbackSrc={DEFAULT_HOSP_IMG}
                        alt={h.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                        {h.accreditations?.slice(0, 2).map((acc: string) => (
                          <span
                            key={acc}
                            className="bg-[#0f1b2d]/90 text-white font-bold text-[9px] px-2 py-0.5 rounded-full backdrop-blur-xs"
                          >
                            {acc}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 space-y-3 text-xs flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-gray-500 text-[11px]">
                          <span className="flex items-center gap-1 font-semibold text-gray-700">
                            <MapPin className="w-3.5 h-3.5 text-[#2f7b62]" />
                            <span>{h.city}, India</span>
                          </span>
                          <span className="flex items-center gap-1 font-bold text-gray-900">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{h.public_rating || '4.8'}</span>
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm text-[#0f1b2d] mt-1.5 leading-snug line-clamp-1">
                          {h.name}
                        </h3>
                      </div>

                      <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-gray-500">{h.bed_count ? `${h.bed_count} Beds` : 'Tertiary Specialty'}</span>
                          <span className="text-gray-300">·</span>
                          <PriceDisplay amountUsd={4200} size="xs" className="text-[#2f7b62]" />
                        </div>
                        <Link
                          href={`/hospital/${h.slug}`}
                          className="text-[#2f7b62] hover:text-[#266450] font-bold text-xs inline-flex items-center gap-1"
                        >
                          <span>Explore Hospital</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Specialists Section */}
          {(tab === 'all' || tab === 'doctors') && doctors.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0f1b2d] flex items-center gap-2">
                  <UserSquare2 className="w-5 h-5 text-[#2f7b62]" />
                  <span>Senior Specialists ({doctors.length})</span>
                </h2>
                <Link href="/doctors" className="text-xs text-[#2f7b62] font-bold hover:underline">
                  View all specialists →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {doctors.map((d: any) => (
                  <div
                    key={d.id}
                    className="bg-white p-5 rounded-3xl border border-gray-200 shadow-xs space-y-3 text-xs hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={d.image_url || DEFAULT_DOC_IMG}
                          fallbackSrc={DEFAULT_DOC_IMG}
                          alt={d.full_name}
                          className="w-12 h-12 rounded-2xl object-cover border flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-xs text-gray-900 line-clamp-1">{d.full_name}</h4>
                          <span className="text-[10px] font-bold text-[#2f7b62] block mt-0.5">{d.specialty}</span>
                        </div>
                      </div>

                      <div className="text-[11px] text-gray-500 space-y-0.5">
                        <p className="line-clamp-1">{d.hospital_affiliation_name || 'Accredited Center'}</p>
                        <p className="line-clamp-1">{d.city}, India</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] text-gray-400 block font-medium">Video Consult:</span>
                        <PriceDisplay amount={d.teleconsult_fee_usd || 35} className="font-bold text-[#2f7b62] text-xs" />
                      </div>
                      <Link
                        href={`/doctor/${d.slug}`}
                        className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3 py-1.5 rounded-xl font-bold text-[11px] transition shadow-2xs"
                      >
                        Profile
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {totalCount === 0 && (
            <div className="bg-white p-12 text-center rounded-3xl border border-gray-200 text-gray-500 space-y-3">
              <Search className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="font-extrabold text-base text-gray-800">No Direct Results for &quot;{q}&quot;</h3>
              <p className="text-xs max-w-md mx-auto">
                Try searching by medical condition (e.g. &quot;Cardiac&quot;, &quot;Knee&quot;, &quot;Liver&quot;) or Indian medical hub (e.g. &quot;Delhi&quot;, &quot;Mumbai&quot;, &quot;Chennai&quot;).
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  href="/hospitals"
                  className="bg-[#2f7b62] text-white px-5 py-2 rounded-xl font-bold text-xs"
                >
                  Browse Hospitals
                </Link>
                <Link
                  href="/treatments"
                  className="bg-gray-100 text-gray-800 px-5 py-2 rounded-xl font-bold text-xs"
                >
                  Browse Procedures
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
