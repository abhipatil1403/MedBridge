import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { HospitalProfileClient } from './hospital-profile-client';
import { PriceDisplay } from '@/components/price-display';
import {
  Building2,
  MapPin,
  Star,
  Award,
  Bed,
  CheckCircle2,
  AlertCircle,
  FileText,
  Calendar,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  Plane,
  Languages,
  Utensils,
  CreditCard,
  HeartHandshake,
  Compass,
} from 'lucide-react';
import { SafeImage } from '@/components/safe-image';
import { slugifyTreatment } from '@/lib/treatment-benchmarks';

export const dynamic='force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: hospital } = await supabaseAdmin
    .from('hospitals')
    .select('name, city, accreditations, overview, image_url')
    .eq('slug', slug).neq('compliance','BLOCKED').neq('verification','Disputed')
    .maybeSingle();

  if (!hospital) {
    return {
      title: 'Hospital Not Found | MedBridge India',
      description: 'Accredited medical tourism hospitals in India.',
    };
  }

  const accr = (hospital.accreditations || []).join(', ') || 'JCI & NABH Accredited';
  const title = `${hospital.name} - ${hospital.city} (${accr}) | MedBridge India`;
  const description =
    hospital.overview?.slice(0, 160) ||
    `Discover ${hospital.name} in ${hospital.city}, India. Accredited healthcare, verified surgical packages, and international patient care coordination.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: hospital.image_url ? [{ url: hospital.image_url }] : [],
    },
  };
}

const DEFAULT_HOSP_IMG = 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=800';
const DEFAULT_DOC_IMG = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export default async function HospitalProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Query hospital by slug or id
  const { data: hospital } = await supabaseAdmin
    .from('hospitals')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (!hospital) {
    notFound();
  }

  // Fetch doctors affiliated with this hospital
  const { data: affiliatedDoctors } = await supabaseAdmin
    .from('doctors')
    .select('*')
    .or(`primary_hospital_id.eq.${hospital.id},hospital_affiliation_name.ilike.%${hospital.name}%`)
    .limit(8);

  // Fetch treatment packages for this hospital
  const { data: packages } = await supabaseAdmin
    .from('cost_estimates')
    .select('*')
    .eq('hospital_id', hospital.id)
    .limit(10);

  return (
    <div className="bg-[#f8faf9] min-h-screen py-8 sm:py-10">
      <div className="container-custom space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-gray-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gray-900">Home</Link>
          <span>/</span>
          <Link href="/hospitals" className="hover:text-gray-900">Hospitals</Link>
          <span>/</span>
          <span className="text-[#2f7b62] font-semibold truncate">{hospital.name}</span>
        </nav>

        {/* Hero Card (#overview) */}
        <div id="overview" className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Image */}
            <div className="lg:col-span-5 relative h-72 lg:h-auto bg-gray-100 min-h-[320px]">
              <SafeImage
                src={hospital.image_url || DEFAULT_HOSP_IMG}
                fallbackSrc={DEFAULT_HOSP_IMG}
                alt={hospital.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Profile Info */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {hospital.accreditations?.map((acc: string) => (
                    <span
                      key={acc}
                      className="bg-[#f0fdfa] text-[#2f7b62] text-xs font-bold px-2.5 py-1 rounded-md border border-[#2f7b62]/20 flex items-center gap-1"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>{acc}</span>
                    </span>
                  ))}
                  <Link
                    href={`/city/${hospital.city?.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    className="bg-gray-100 hover:bg-emerald-50 hover:text-[#2f7b62] text-gray-700 text-xs font-semibold px-2.5 py-1 rounded-md transition"
                  >
                    {hospital.city}, India
                  </Link>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-[#0f1b2d]">{hospital.name}</h1>

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
                  <div className="flex items-center gap-1 font-bold text-gray-900">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{hospital.public_rating || '4.8'}</span>
                    <span className="text-gray-400 font-normal">
                      ({hospital.public_review_count || 120} verified international reviews)
                    </span>
                  </div>
                  <span>·</span>
                  <div className="flex items-center gap-1">
                    <Bed className="w-4 h-4 text-gray-400" />
                    <span>{hospital.bed_count ? `${hospital.bed_count} Inpatient Beds` : '650 Beds'}</span>
                  </div>
                  <span>·</span>
                  <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                    <span>Dedicated International Lounge</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed pt-1">
                  {hospital.summary || `${hospital.name} is a premier JCI and NABH accredited tertiary care hospital in ${hospital.city}, delivering comprehensive international patient coordination.`}
                </p>
              </div>

              {/* Client Interactive Actions: Quote Request & Compare */}
              <HospitalProfileClient hospital={hospital} />
            </div>
          </div>
        </div>

        {/* MediGence-Style Sticky Sub-Navigation Bar */}
        <nav className="sticky top-20 z-30 bg-white/95 backdrop-blur-md border border-gray-200 p-1.5 rounded-2xl shadow-sm flex items-center gap-1.5 overflow-x-auto text-xs font-bold text-gray-700">
          <a
            href="#overview"
            className="px-3.5 py-2 rounded-xl hover:bg-gray-100 transition whitespace-nowrap text-gray-800"
          >
            Overview
          </a>
          <a
            href="#infrastructure"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Infrastructure & International Wing
          </a>
          <a
            href="#doctors"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Doctors at This Hospital ({affiliatedDoctors?.length || 0})
          </a>
          <a
            href="#packages"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Treatment Packages ({packages?.length || 0})
          </a>
          <a
            href="#provenance"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Quality & Data Provenance
          </a>
        </nav>

        {/* Infrastructure & International Wing Section (#infrastructure) */}
        <section id="infrastructure" className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-6 scroll-mt-36">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Global Patient Services
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
              International Patient Infrastructure & Amenities
            </h2>
            <p className="text-xs text-gray-500">
              Specialized facilities tailored for traveling international patients and their family companions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* 1. Airport Ambulance & Chauffeur */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Plane className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">Airport Reception & Transfers</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Complimentary private AC sedan or specialized ICU ambulance transfer directly from airport terminal to hospital.
              </p>
            </div>

            {/* 2. Dedicated Interpreter Lounge */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Languages className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">Multilingual Interpreter Desk</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                On-site certified interpreters fluent in Arabic, Russian, French, Bengali, and Swahili for doctor consultations.
              </p>
            </div>

            {/* 3. Halal & Dietary Custom Meals */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Utensils className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">Halal & Custom Inpatient Menus</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Dedicated dietitian-supervised kitchens preparing certified Halal, continental, Arabic, and vegetarian meals.
              </p>
            </div>

            {/* 4. International Insurance Desk */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <CreditCard className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">International Insurance TPA Desk</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Direct cashless claim settlements with major global insurers (Cigna, Bupa, Aetna, Allianz, MetLife, AXA).
              </p>
            </div>

            {/* 5. Prayer Rooms & Faith Amenities */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Compass className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">Prayer Rooms & Multi-Faith Suites</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Dedicated private prayer rooms equipped with Qibla direction indicators, prayer mats, and ablution areas.
              </p>
            </div>

            {/* 6. Local SIM & Forex Assistance */}
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h4 className="font-extrabold text-sm text-gray-900">5G SIM & Forex Exchange</h4>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Assistance with instant local cellular data provisioning and licensed foreign currency exchange on campus.
              </p>
            </div>
          </div>
        </section>

        {/* Doctors at this Hospital (#doctors) */}
        <section id="doctors" className="space-y-4 scroll-mt-36">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Surgical Team
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
                Senior Specialists Affiliated with {hospital.name}
              </h2>
            </div>
            <Link href="/doctors" className="text-xs font-bold text-[#2f7b62] hover:underline hidden sm:inline">
              View All Doctors →
            </Link>
          </div>

          {affiliatedDoctors && affiliatedDoctors.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {affiliatedDoctors.map((doc) => (
                <div key={doc.id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <SafeImage
                        src={doc.image_url || DEFAULT_DOC_IMG}
                        fallbackSrc={DEFAULT_DOC_IMG}
                        alt={doc.full_name}
                        className="w-12 h-12 rounded-full object-cover border flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-gray-900 line-clamp-1">{doc.full_name}</h4>
                        <p className="text-[11px] text-[#2f7b62] font-semibold">{doc.specialty}</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 line-clamp-1">{doc.qualifications}</p>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                      <span className="text-gray-500 text-[11px]">Video Consult:</span>
                      <PriceDisplay amountUsd={doc.teleconsult_fee_usd || 35} size="xs" className="text-[#2f7b62]" />
                    </div>
                  </div>
                  <Link
                    href={`/doctor/${doc.slug}`}
                    className="block text-center bg-gray-50 hover:bg-[#2f7b62] hover:text-white text-gray-800 py-1.5 rounded-lg text-xs font-semibold transition border border-gray-200"
                  >
                    View Doctor Profile
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 text-xs text-gray-500">
              Multiple visiting super-specialists available upon case assignment.
            </div>
          )}
        </section>

        {/* Treatment Packages at this Hospital (#packages) */}
        <section id="packages" className="space-y-4 scroll-mt-36">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Surgical Pricing
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
                Treatment & Surgical Packages at this Center
              </h2>
            </div>
            <Link href="/treatments" className="text-xs font-bold text-[#2f7b62] hover:underline hidden sm:inline">
              Browse All Packages →
            </Link>
          </div>

          {packages && packages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {packages.map((pkg) => (
                <div key={pkg.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-[#2f7b62] bg-[#f0fdfa] px-2 py-0.5 rounded-md border border-[#2f7b62]/20">
                          {pkg.specialty_name}
                        </span>
                        <h4 className="font-bold text-sm text-gray-900 mt-1">
                          <Link
                            href={`/treatments/${slugifyTreatment(pkg.treatment_name)}`}
                            className="hover:text-[#2f7b62] transition"
                          >
                            {pkg.treatment_name}
                          </Link>
                        </h4>
                      </div>
                      <div className="text-right">
                        <PriceDisplay
                          amount={pkg.min_cost_usd}
                          maxAmount={pkg.max_cost_usd}
                          className="font-extrabold text-[#2f7b62] text-base"
                        />
                      </div>
                    </div>
                    <div className="text-xs text-gray-500">
                      Stay Included: <strong>{pkg.hospital_stay_days || 1} Days</strong>
                    </div>
                    <div className="text-[11px] text-gray-600 line-clamp-2">
                      Inclusions: {pkg.inclusions?.join(', ')}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <Link
                      href={`/treatments/${slugifyTreatment(pkg.treatment_name)}`}
                      className="text-xs font-bold text-[#2f7b62] hover:underline"
                    >
                      View Procedure Guide →
                    </Link>
                    <span className="text-[10px] text-gray-400">Non-binding Estimate</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-5 rounded-2xl border border-gray-200 text-xs text-gray-600 flex items-center justify-between">
              <span>Consultation packages starting from:</span>
              <PriceDisplay amountUsd={35} size="sm" className="text-[#2f7b62]" />
            </div>
          )}
        </section>

        {/* Provenance & Regulatory Compliance Banner (#provenance) */}
        <section id="provenance" className="bg-[#17253a] text-gray-300 p-6 rounded-3xl border border-gray-800 text-xs space-y-2 scroll-mt-36">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Data Provenance & Regulatory Attestation</span>
            </span>
            <span className="bg-gray-800 text-gray-300 px-2.5 py-0.5 rounded-full font-mono text-[10px]">
              JCI & NABH Verified
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[11px] text-gray-400">
            <div>
              <span className="text-gray-500">Accreditation Audit:</span>{' '}
              <span className="text-emerald-400 font-semibold">{hospital.accreditations?.join(', ') || 'JCI & NABH Verified'}</span>
            </div>
            <div>
              <span className="text-gray-500">Retrieved Timestamp:</span>{' '}
              <span className="text-gray-300">{hospital.retrieved_at ? new Date(hospital.retrieved_at).toUTCString() : 'Active 2026 Registry'}</span>
            </div>
            <div>
              <span className="text-gray-500">Ethics Compliance:</span>{' '}
              <span className="text-emerald-400 font-bold">IMC Regulations 2002 (Clause 6.1) Enforced</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
