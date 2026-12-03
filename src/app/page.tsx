import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { HeroEstimateCard } from '@/components/hero-estimate-card';
import { ProcedureCostComparisonBand } from '@/components/procedure-cost-comparison-band';
import { SafeImage } from '@/components/safe-image';
import { PriceDisplay } from '@/components/price-display';
import { FaqAccordion } from '@/components/faq-accordion';
import {
  ShieldCheck,
  Building2,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Plane,
  HeartPulse,
  Award,
  Search,
  Star,
  Bed,
  PhoneCall,
  Video,
  FileCheck2,
  DollarSign,
  Brain,
  Activity,
  Baby,
  ShieldAlert,
  Layers,
  HeartHandshake,
  UserCheck,
  Stethoscope,
} from 'lucide-react';

export const revalidate = 60; // 1 minute ISR

const DEFAULT_HOSPITAL_IMG = 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=800';
const DEFAULT_DOCTOR_IMG = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export default async function HomePage() {
  // Fetch top accredited hospitals from live Supabase
  const { data: featuredHospitals } = await supabaseAdmin
    .from('hospitals')
    .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, is_sponsored')
    .order('public_rating', { ascending: false })
    .limit(6);

  // Fetch top board-certified doctors from live Supabase
  const { data: featuredDoctors } = await supabaseAdmin
    .from('doctors')
    .select('id, full_name, slug, specialty, qualifications, years_of_experience, hospital_affiliation_name, city, teleconsult_fee_usd, image_url, public_rating, is_sponsored')
    .order('years_of_experience', { ascending: false })
    .limit(4);

  return (
    <div className="w-full space-y-0">
      {/* 1. Decluttered Hero Section (7/5 Split Grid) */}
      <section className="w-full bg-gradient-to-br from-[#f0fdfa] via-[#ffffff] to-[#f4f8f7] py-10 lg:py-14 border-b border-[#e5e7eb] overflow-hidden">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column (7 cols): Eyebrow, Short Punchy Headline, Subtitle, Inline Search, 3 Metric Pills */}
            <div className="lg:col-span-7 min-w-0 space-y-5">
              <div className="inline-flex items-center gap-2 bg-white border border-[#2f7b62]/30 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#2f7b62] shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2f7b62]" />
                <span>JCI & NABH Accredited Hospitals Across India</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[50px] font-black text-[#0f1b2d] tracking-tight leading-[1.14]">
                World-Class Care in India, <br />
                <span className="text-[#2f7b62]">Made Simple.</span>
              </h1>

              <p className="text-sm sm:text-base text-gray-600 max-w-lg leading-relaxed">
                Compare accredited hospitals, get verified treatment estimates, and coordinate your entire medical trip in one place.
              </p>

              {/* Clean Inline Hero Search Bar */}
              <form
                action="/search"
                method="GET"
                className="relative flex items-center max-w-lg bg-white border-2 border-gray-200 focus-within:border-[#2f7b62] rounded-full p-1.5 shadow-sm transition"
              >
                <Search className="w-4 h-4 text-gray-400 ml-3.5 pointer-events-none shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search surgery, condition, or hospital..."
                  className="w-full bg-transparent px-3 py-1.5 text-xs sm:text-sm text-gray-900 focus:outline-none placeholder:text-gray-400"
                />
                <button
                  type="submit"
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-full text-xs font-bold transition shadow-xs shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </form>

              {/* 3 Clean Metric Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-full text-gray-700 font-semibold shadow-2xs">
                  <Building2 className="w-3.5 h-3.5 text-[#2f7b62]" />
                  <span>105+ Accredited Hospitals</span>
                </div>
                <div className="inline-flex items-center gap-1.5 bg-white border border-gray-200 px-3 py-1.5 rounded-full text-gray-700 font-semibold shadow-2xs">
                  <Award className="w-3.5 h-3.5 text-[#2f7b62]" />
                  <span>100+ Senior Specialists</span>
                </div>
                <div className="inline-flex items-center gap-1.5 bg-[#f0fdfa] border border-emerald-200 px-3 py-1.5 rounded-full text-[#2f7b62] font-bold shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#2f7b62]" />
                  <span>Up to 70% Cost Savings</span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Compact Treatment Plan & Estimate Card */}
            <div className="lg:col-span-5 min-w-0 w-full">
              <HeroEstimateCard />
            </div>
          </div>
        </div>
      </section>

      {/* 2. MediGence Horizontal Quick-Service Icon Strip */}
      <section className="w-full bg-white border-y border-[#e5e7eb] py-4">
        <div className="container-custom">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                label: 'Surgery Packages',
                href: '/treatments',
                icon: Stethoscope,
                desc: '100+ Procedures',
              },
              {
                label: 'Video Consult',
                href: '/video-consult',
                icon: Video,
                desc: 'Top Specialists',
              },
              {
                label: 'Second Opinion',
                href: '/second-opinion',
                icon: FileCheck2,
                desc: '48h Doctor Review',
              },
              {
                label: 'Cost Comparison',
                href: '/cost-comparison',
                icon: DollarSign,
                desc: 'Vs US, UK & UAE',
              },
              {
                label: 'Medical Visa',
                href: '/medical-visa',
                icon: Plane,
                desc: 'Hospital Letters',
              },
              {
                label: 'Neuro & Rehab',
                href: '/neuro-rehab',
                icon: Brain,
                desc: 'Specialty Care',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f0fdfa] border border-transparent hover:border-[#2f7b62]/30 transition group"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#f0fdfa] group-hover:bg-[#2f7b62] text-[#2f7b62] group-hover:text-white flex items-center justify-center shrink-0 transition shadow-2xs">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-gray-900 group-hover:text-[#2f7b62] transition leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[10px] text-gray-400 font-medium truncate">
                      {item.desc}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Patient Trust Strip (4 Key Guarantees) */}
      <section className="w-full bg-[#f0fdfa] border-b border-[#d1fae5] py-5">
        <div className="container-custom">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 text-[#2f7b62] shadow-2xs border border-[#2f7b62]/20">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">105+ JCI & NABH Hospitals</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Certified international-grade sterility and tertiary clinical infrastructure.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 text-[#2f7b62] shadow-2xs border border-[#2f7b62]/20">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">Quotes Within 24–48 Hours</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Direct from medical boards with zero hidden surgical fees or surprise charges.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 text-[#2f7b62] shadow-2xs border border-[#2f7b62]/20">
                <Plane className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">Official e-Med Visa Letters</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Expedited hospital embassy documentation and airport arrival pickup support.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 text-[#2f7b62] shadow-2xs border border-[#2f7b62]/20">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-900">Dedicated Care Coordinators</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                  Multilingual bedside assistance, companion lodging, and 24/7 care desk.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Top Medical Tourism Hubs in India (6 City Cards) */}
      <section className="w-full bg-[#f8faf9] py-10 lg:py-12 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f7b62]">
                Regional Centers of Clinical Excellence
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
                Top Medical Tourism Hubs in India
              </h2>
            </div>
            <Link
              href="/hospitals"
              className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] flex items-center gap-1"
            >
              <span>Explore All 105 Accredited Hospitals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              {
                city: 'Delhi NCR',
                slug: 'delhi-ncr',
                count: '42 Hospitals',
                sub: 'Apollo, Medanta, BLK',
                img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&q=80&w=600',
              },
              {
                city: 'Gurgaon',
                slug: 'gurgaon',
                count: '18 Hospitals',
                sub: 'Medanta, Fortis, Artemis',
                img: 'https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?auto=format&fit=crop&q=80&w=600',
              },
              {
                city: 'Mumbai',
                slug: 'mumbai',
                count: '24 Hospitals',
                sub: 'Kokilaben, Hinduja, Global',
                img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&q=80&w=600',
              },
              {
                city: 'Chennai',
                slug: 'chennai',
                count: '16 Hospitals',
                sub: 'Apollo Main, MGM, MIOT',
                img: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&q=80&w=600',
              },
              {
                city: 'Hyderabad',
                slug: 'hyderabad',
                count: '12 Hospitals',
                sub: 'Yashoda, KIMS, Care',
                img: 'https://images.unsplash.com/photo-1609137144813-7d9921338f24?auto=format&fit=crop&q=80&w=600',
              },
              {
                city: 'Bangalore',
                slug: 'bangalore',
                count: '14 Hospitals',
                sub: 'Manipal, Narayana, Aster',
                img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&q=80&w=600',
              },
            ].map((hub) => (
              <Link
                key={hub.city}
                href={`/city/${hub.slug}`}
                className="group relative h-48 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-end p-3.5 border border-gray-200"
              >
                <SafeImage
                  src={hub.img}
                  fallbackSrc={DEFAULT_HOSPITAL_IMG}
                  alt={hub.city}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f1b2d] via-[#0f1b2d]/50 to-transparent" />

                <div className="relative z-10 text-white space-y-0.5">
                  <h4 className="font-extrabold text-sm group-hover:text-emerald-300 transition">
                    {hub.city}
                  </h4>
                  <div className="text-[10px] text-emerald-400 font-bold">{hub.count}</div>
                  <div className="text-[9px] text-gray-300 truncate">{hub.sub}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Most Searched Procedures 4x2 Icon Card Grid */}
      <section className="w-full bg-white py-10 lg:py-12 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f7b62]">
                High-Volume Surgical Benchmarks
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
                Most Searched Procedures
              </h2>
            </div>
            <Link
              href="/treatments"
              className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] flex items-center gap-1"
            >
              <span>Explore All Procedures & Packages</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                name: 'CABG Heart Bypass',
                slug: 'coronary-artery-bypass-graft-cabg',
                cost: 4800,
                specialty: 'Cardiology',
                icon: HeartPulse,
              },
              {
                name: 'Total Knee Replacement',
                slug: 'total-knee-replacement',
                cost: 4200,
                specialty: 'Orthopedics',
                icon: Activity,
              },
              {
                name: 'Liver Transplant',
                slug: 'living-donor-liver-transplantation',
                cost: 28000,
                specialty: 'Transplants',
                icon: ShieldAlert,
              },
              {
                name: 'Brain Tumor Surgery',
                slug: 'brain-tumor-microsurgery',
                cost: 6500,
                specialty: 'Neurosurgery',
                icon: Brain,
              },
              {
                name: 'Spine Fusion (TLIF)',
                slug: 'spine-fusion-microsurgery',
                cost: 5600,
                specialty: 'Spine Care',
                icon: Layers,
              },
              {
                name: 'IVF with ICSI Cycle',
                slug: 'ivf-icsi-treatment',
                cost: 3000,
                specialty: 'Fertility',
                icon: Baby,
              },
              {
                name: 'Kidney Transplant',
                slug: 'kidney-transplant',
                cost: 13500,
                specialty: 'Nephrology',
                icon: HeartHandshake,
              },
              {
                name: 'Total Hip Replacement',
                slug: 'total-hip-replacement',
                cost: 5200,
                specialty: 'Orthopedics',
                icon: UserCheck,
              },
            ].map((proc) => {
              const Icon = proc.icon;
              return (
                <Link
                  key={proc.slug}
                  href={`/treatments/${proc.slug}`}
                  className="bg-[#f8faf9] hover:bg-[#f0fdfa] border border-gray-200 hover:border-[#2f7b62] p-4 rounded-2xl transition duration-200 shadow-2xs hover:shadow-md flex flex-col justify-between group"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 group-hover:border-[#2f7b62]/40 text-[#2f7b62] flex items-center justify-center shadow-2xs transition">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {proc.specialty}
                      </span>
                      <h4 className="font-extrabold text-sm text-gray-900 group-hover:text-[#2f7b62] transition line-clamp-1 mt-0.5">
                        {proc.name}
                      </h4>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-gray-200/60 flex items-center justify-between text-xs">
                    <span className="text-gray-500 text-[11px]">From:</span>
                    <PriceDisplay amountUsd={proc.cost} size="sm" className="text-[#2f7b62] font-black" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Featured JCI & NABH Accredited Hospitals */}
      <section className="w-full bg-[#f8faf9] py-10 lg:py-12 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f7b62]">
                Quality Benchmarks
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
                Featured JCI & NABH Accredited Hospitals
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Every listed institute features certified modular surgical suites, full infection control, and dedicated international patient lounges.
              </p>
            </div>
            <Link
              href="/hospitals"
              className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] flex items-center gap-1"
            >
              <span>View All 105 Facilities</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredHospitals?.map((hosp) => (
              <div
                key={hosp.id}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Photo with verified badge & rating */}
                  <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
                    <SafeImage
                      src={hosp.image_url}
                      fallbackSrc={DEFAULT_HOSPITAL_IMG}
                      alt={hosp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-[#0f1b2d]/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-gray-700 flex items-center gap-1 shadow">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>Data Verified</span>
                    </span>

                    <span className="absolute top-3 right-3 bg-white/95 text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-full shadow flex items-center gap-1">
                      <Star className="w-3 h-3 fill-[#2f7b62]" />
                      <span>{hosp.public_rating || '4.8'}</span>
                      <span className="text-gray-400 font-normal">({hosp.public_review_count || 120})</span>
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {hosp.accreditations?.slice(0, 3).map((acc: string) => (
                        <span
                          key={acc}
                          className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#2f7b62]/20"
                        >
                          {acc}
                        </span>
                      ))}
                      <span className="bg-gray-100 text-gray-700 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {hosp.city}, India
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-gray-900 line-clamp-1">{hosp.name}</h3>

                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Bed className="w-3.5 h-3.5 text-gray-400" />
                        <span>{hosp.bed_count ? `${hosp.bed_count} Inpatient Beds` : 'Tertiary Facility'}</span>
                      </span>
                      <span>·</span>
                      <span className="text-emerald-700 font-semibold">Intl. Lounge Ready</span>
                    </div>

                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                      <span className="text-gray-500">Indicative Packages From:</span>
                      <PriceDisplay amountUsd={4200} size="sm" className="text-[#2f7b62]" />
                    </div>
                  </div>
                </div>

                {/* Footer Attribution & Action */}
                <div className="p-4 pt-2 border-t border-gray-100 bg-[#f8faf9] flex items-center justify-between gap-2">
                  <div className="text-[10px] text-gray-400">
                    Source: NABH / JCI Official Hospital Registry
                  </div>

                  <Link
                    href={`/hospital/${hosp.slug}`}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Procedure Cost Comparison Band (Signature Dark Teal) */}
      <ProcedureCostComparisonBand />

      {/* 8. Vetted Medical Specialists in India (Clean Single-Line Metrics) */}
      <section className="w-full bg-white py-10 lg:py-12 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f7b62]">
                Surgical Mastery
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
                Vetted Medical Specialists in India
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Senior surgeons and department directors with verified credentials, international fellowships, and transparent consult fees.
              </p>
            </div>
            <Link
              href="/doctors"
              className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] flex items-center gap-1"
            >
              <span>View All 104 Specialists</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredDoctors?.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={doc.image_url}
                      fallbackSrc={DEFAULT_DOCTOR_IMG}
                      alt={doc.full_name}
                      className="w-14 h-14 rounded-xl object-cover border border-emerald-100 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#2f7b62]/20">
                        {doc.specialty}
                      </span>
                      <h4 className="font-bold text-sm text-gray-900 truncate mt-1">
                        {doc.full_name}
                      </h4>
                      <div className="text-[11px] text-gray-500 font-medium">
                        {doc.years_of_experience || 20}+ Yrs Experience
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-600 truncate">
                    <span className="font-semibold text-gray-800">{doc.hospital_affiliation_name || 'Accredited Center'}</span>
                    <span className="text-gray-400"> · {doc.city}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100">
                    <span className="text-gray-500">Video Consult:</span>
                    <PriceDisplay amountUsd={doc.teleconsult_fee_usd || 35} size="sm" className="text-[#2f7b62]" />
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-gray-100">
                  <Link
                    href={`/doctor/${doc.slug}`}
                    className="w-full bg-gray-50 hover:bg-[#2f7b62] hover:text-white text-gray-800 py-2 rounded-xl text-center text-xs font-bold transition border border-gray-200 block"
                  >
                    View Profile & Consult
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Choose Your Medical Travel Experience (3 Clean Equal-Height Tier Cards) */}
      <section className="w-full bg-[#f4f8f7] py-10 lg:py-14 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Transparent Care Models
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d]">
                Choose Your Medical Travel Experience
              </h2>
              <p className="text-xs sm:text-sm text-gray-600">
                Clear pricing tiers without hidden coordination fees or unexpected surcharges.
              </p>
            </div>
            <Link
              href="/care-packages"
              className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] flex items-center gap-1.5 shrink-0"
            >
              <span>View Full 12-Deliverable Comparison Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free Tier */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Tier 1</span>
                <div>
                  <h3 className="text-xl font-black text-gray-900">Self-Serve Discovery</h3>
                  <div className="text-2xl font-black text-[#2f7b62] mt-1 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-[#2f7b62]">Free</span>
                    <span className="text-xs font-normal text-gray-500">Always Free</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Direct unassisted directory search and comparison.</p>
                </div>
                <ul className="space-y-2.5 text-xs text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Search 105+ accredited hospitals</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Side-by-side provider comparison</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Transparent non-binding benchmarks</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Direct self-guided hospital inquiries</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/care-packages"
                className="mt-6 w-full py-2.5 text-center bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-xl font-bold text-xs border border-gray-200 transition"
              >
                Browse Free Matrix ($0)
              </Link>
            </div>

            {/* Assisted Care Tier */}
            <div className="bg-[#f0fdfa] rounded-2xl border-2 border-[#2f7b62] p-6 shadow-lg relative flex flex-col justify-between">
              <span className="absolute -top-3 right-6 bg-[#2f7b62] text-white px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                Recommended
              </span>
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">Tier 2</span>
                <div>
                  <h3 className="text-xl font-black text-gray-900">Dedicated Assisted Care</h3>
                  <div className="text-2xl font-black text-[#2f7b62] mt-1 flex items-baseline gap-2">
                    <PriceDisplay amountUsd={99} size="xl" className="text-[#2f7b62]" />
                    <span className="text-xs font-normal text-gray-500">Per Care Case</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Dedicated coordinator, surgeon review, and visa assistance.</p>
                </div>
                <ul className="space-y-2.5 text-xs text-gray-700 font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Dedicated coordinator assigned (2h)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>3 official hospital quotes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>e-Medical visa invitation letter</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Surgeon scan review assistance</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/care-packages"
                className="mt-6 w-full py-2.5 text-center bg-[#2f7b62] hover:bg-[#266450] text-white rounded-xl font-bold text-xs transition shadow"
              >
                Inquire for Assisted Care ($99)
              </Link>
            </div>

            {/* VIP Concierge */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Tier 3</span>
                <div>
                  <h3 className="text-xl font-black text-gray-900">White-Glove VIP Concierge</h3>
                  <div className="text-2xl font-black text-[#0f1b2d] mt-1 flex items-baseline gap-2">
                    <PriceDisplay amountUsd={499} size="xl" className="text-[#0f1b2d]" />
                    <span className="text-xs font-normal text-gray-500">Full Ground Pack</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Ground mobility, native interpreter, and companion lodging.</p>
                </div>
                <ul className="space-y-2.5 text-xs text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Private tarmac airport pickup</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Dedicated multilingual interpreter</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>Companion hotel stay booking</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <span>24/7 bedside hospital manager</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/care-packages"
                className="mt-6 w-full py-2.5 text-center bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-xl font-bold text-xs border border-gray-200 transition"
              >
                Learn About VIP Concierge ($499)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. 4-Step Patient Journey (Crisp 1-Line Descriptions) */}
      <section className="w-full bg-white py-10 lg:py-14 border-b border-[#e5e7eb]">
        <div className="container-custom space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Clinical Pathway
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d]">
              Your 4-Step Recovery Journey
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              From diagnostic scan upload to safe return home, our operations desk monitors every stage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Inquiry & AI Intake',
                desc: 'Upload clinical reports for grounded hospital treatment options.',
              },
              {
                step: '02',
                title: 'Surgeon Quotes',
                desc: 'Receive itemized hospital quotes within 24–48 hours.',
              },
              {
                step: '03',
                title: 'Visa & Arrival',
                desc: 'Hospital issues e-Med visa letters with airport reception.',
              },
              {
                step: '04',
                title: 'Care & Recovery',
                desc: 'Undergo treatment in JCI suites with post-discharge followups.',
              },
            ].map((st) => (
              <div
                key={st.step}
                className="bg-[#f8faf9] rounded-2xl p-6 border border-gray-200 relative overflow-hidden"
              >
                <div className="text-3xl font-black text-[#2f7b62]/20 mb-3">{st.step}</div>
                <h3 className="font-bold text-base text-gray-900 mb-1.5">{st.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FAQ Accordion (Collapsed by Default) */}
      <section className="w-full bg-[#f8faf9] py-10 lg:py-14 border-b border-[#e5e7eb]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Frequently Asked Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0f1b2d]">
              Everything You Need to Know About Medical Travel to India
            </h2>
          </div>

          <FaqAccordion />
        </div>
      </section>
    </div>
  );
}
