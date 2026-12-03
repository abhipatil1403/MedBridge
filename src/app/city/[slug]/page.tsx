import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getCityData, CITIES_DATA } from '@/lib/city-data';
import { CityClient } from './city-client';
import { PriceDisplay } from '@/components/price-display';
import { SafeImage } from '@/components/safe-image';
import {
  Plane,
  Building2,
  ShieldCheck,
  Languages,
  DollarSign,
  MapPin,
  Calendar,
  CheckCircle2,
} from 'lucide-react';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const city = getCityData(slug);

  if (!city) {
    return {
      title: 'City Hub Not Found | MedBridge India',
      description: 'Accredited medical tourism hubs across India.',
    };
  }

  const title = `Medical Tourism in ${city.name} - JCI Hospitals & Surgeries | MedBridge India`;
  const description = `Discover JCI & NABH accredited hospitals, top surgeons, and transparent surgical packages in ${city.name}. Airport code ${city.airportCode}, average hotel stay $${city.averageHotelCostUsd}/night, and full e-Med visa support.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: city.heroImage }],
    },
  };
}

export default async function CityHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const city = getCityData(slug);

  if (!city) {
    notFound();
  }

  // 1. Fetch accredited hospitals in this city
  const { data: hospitals } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .ilike('city', `%${city.dbCityFilter}%`)
    .order('public_rating', { ascending: false });

  // 2. Fetch top specialists in this city
  const { data: doctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .or(`city.ilike.%${city.dbCityFilter}%,hospital_affiliation_name.ilike.%${city.dbCityFilter}%`)
    .order('years_of_experience', { ascending: false });

  // 3. Fetch surgical packages in this city
  const hospIds = (hospitals || []).map((h) => h.id);
  const { data: packages } = await supabaseAdmin
    .from('cost_estimates')
    .select('*, hospital:hospitals(*)')
    .in('hospital_id', hospIds.length > 0 ? hospIds : ['00000000-0000-0000-0000-000000000000'])
    .order('min_cost_usd', { ascending: false });

  return (
    <div className="bg-[#f8faf9] min-h-screen py-8 sm:py-12">
      <div className="container-custom space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 overflow-hidden" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gray-900 shrink-0">
            Home
          </Link>
          <span className="shrink-0">/</span>
          <Link href="/hospitals" className="hover:text-gray-900 shrink-0">
            Medical Hubs
          </Link>
          <span className="shrink-0">/</span>
          <span className="text-[#2f7b62] font-semibold truncate">{city.shortName}</span>
        </nav>

        {/* Hero Section */}
        <div className="relative rounded-3xl overflow-hidden bg-[#0f1b2d] text-white shadow-xl">
          <div className="absolute inset-0">
            <SafeImage
              src={city.heroImage}
              fallbackSrc="https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&q=80&w=1200"
              alt={city.name}
              className="w-full h-full object-cover opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1b2d] via-[#0f1b2d]/85 to-transparent" />
          </div>

          <div className="relative z-10 p-6 sm:p-10 space-y-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#2f7b62] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Regional Medical Hub
                </span>
                <span className="bg-white/10 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-white/20">
                  {city.hospitalCount}
                </span>
                <span className="bg-white/10 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-white/20">
                  {city.specialistCount}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                {city.name}
              </h1>

              <p className="text-sm sm:text-base text-gray-300 font-medium">
                {city.tagline}
              </p>

              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-w-2xl">
                {city.overview}
              </p>
            </div>

            {/* Key Strengths Pills */}
            <div className="space-y-2 pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Core Clinical Strengths & Surgical Mastery
              </span>
              <div className="flex flex-wrap gap-2">
                {city.keyStrengths.map((str, i) => (
                  <span
                    key={i}
                    className="bg-white/15 backdrop-blur-xs text-white text-xs font-semibold px-3 py-1 rounded-xl border border-white/20 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{str}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* City Logistics Grid (Airport, FRRO, Hotels, Languages) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-800 text-xs">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase text-[10px] tracking-wider">
                  <Plane className="w-3.5 h-3.5" />
                  <span>International Airport</span>
                </div>
                <div className="font-extrabold text-sm text-white">
                  {city.airport} ({city.airportCode})
                </div>
                <p className="text-[11px] text-gray-400">{city.airportDistance}</p>
              </div>

              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase text-[10px] tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Visa & FRRO Concierge</span>
                </div>
                <div className="font-extrabold text-sm text-white">Dedicated Support</div>
                <p className="text-[11px] text-gray-400 leading-snug">{city.frroSupport}</p>
              </div>

              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase text-[10px] tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Recovery Hotel Stays</span>
                </div>
                <div className="font-extrabold text-sm text-emerald-400">
                  <PriceDisplay amountUsd={city.averageHotelCostUsd} size="md" className="text-emerald-400" />
                  <span className="text-[11px] text-gray-400 font-normal"> / Night</span>
                </div>
                <p className="text-[11px] text-gray-400">4-Star Serviced Apartments Near Hospitals</p>
              </div>

              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase text-[10px] tracking-wider">
                  <Languages className="w-3.5 h-3.5" />
                  <span>Common Languages</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {city.languagesSupported.slice(0, 5).map((lang, idx) => (
                    <span
                      key={idx}
                      className="bg-white/10 text-gray-300 text-[10px] font-semibold px-2 py-0.5 rounded-md"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* City Client View (Hospitals, Doctors, Packages, Quote Trigger) */}
        <CityClient
          city={city}
          hospitals={hospitals || []}
          doctors={doctors || []}
          packages={packages || []}
        />
      </div>
    </div>
  );
}
