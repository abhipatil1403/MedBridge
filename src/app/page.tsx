import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { HeroTriageBar } from '@/components/hero-triage-bar';
import { ProcedureCostComparisonBand } from '@/components/procedure-cost-comparison-band';
import { SmartMedicalImage } from '@/components/smart-image';
import { PriceDisplay } from '@/components/price-display';
import { HomeCardActions } from '@/components/home-card-actions';
import {
  ShieldCheck,
  Building2,
  ArrowRight,
  Star,
  Video,
  Plane,
  Upload,
  Scale,
  HeartPulse,
  Sparkles,
  FileCheck2,
  MapPin,
} from 'lucide-react';

export const revalidate = 60;

export default async function HomePage() {
  const [{ data: featuredHospitals }, { data: featuredDoctors }] = await Promise.all([
    supabaseAdmin
      .from('hospitals')
      .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url')
      .order('public_rating', { ascending: false })
      .limit(3),
    supabaseAdmin
      .from('doctors')
      .select('id, full_name, slug, specialty, qualifications, years_of_experience, hospital_affiliation_name, city, teleconsult_fee_usd, image_url, public_rating')
      .order('years_of_experience', { ascending: false })
      .limit(3),
  ]);

  return (
    <div className="w-full bg-[#FAFAF9]">
      {/* 1. Asymmetric 55/45 Precision Hero (Micro-dot Architectural Texture) */}
      <section className="w-full bg-hairline-grid border-b border-slate-200/80 py-8 lg:py-10">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column (~55% / 7 cols) */}
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-md border border-[#D99B26]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A]">
                <ShieldCheck strokeWidth={1.35} className="w-3.5 h-3.5 text-[#D99B26]" />
                <span>JCI &amp; NABH Verified Network • NMC Clause 6.1 Compliant</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0B1F3A] tracking-tight leading-[1.12]">
                Transparent Indian Healthcare for International Patients.
              </h1>

              <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
                Compare verified surgical packages, get AI-structured second opinions, and coordinate visa-to-recovery care.
              </p>

              {/* Integrated 4-Field Triage & Search Bar */}
              <HeroTriageBar />

              {/* Compact Proof Strip */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold text-[#0B1F3A]">
                <span>105 Accredited Hospitals</span>
                <span className="text-slate-300">•</span>
                <span>104 Specialists</span>
                <span className="text-slate-300">•</span>
                <span>145 Fixed-Scope Packages</span>
                <span className="text-slate-300">•</span>
                <span className="text-[#0B5C4C]">10 Live Currencies</span>
              </div>
            </div>

            {/* Right Column (~45% / 5 cols): Framed Bespoke Image + 3 Hairline Telemetry Cards */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl border border-slate-200/80 bg-white p-1.5">
                <SmartMedicalImage
                  src="/images/hero-care-hub.jpg"
                  fallbackSrc="/images/hospital-atrium.jpg"
                  alt="MedBridge India International Consultation Lounge"
                  entityType="scene"
                  aspectRatio="16/10"
                  priority
                  wrapperClassName="rounded-xl"
                />

                {/* Top-Left Floating Telemetry Card */}
                <div className="hidden sm:block absolute top-4 left-4 rounded-xl border border-slate-200/80 bg-white/95 backdrop-blur-md px-3 py-2 shadow-sm">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                    Cardiac Bypass (CABG) • $5,200 USD
                  </div>
                  <div className="text-[11px] font-semibold text-[#0B1F3A]">
                    68% lower vs. US/UAE
                  </div>
                </div>

                {/* Bottom-Left Floating Telemetry Card */}
                <div className="hidden sm:block absolute bottom-4 left-4 rounded-xl border border-slate-200/80 bg-white/95 backdrop-blur-md px-3 py-2 shadow-sm">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0B1F3A]">
                    <span className="w-2 h-2 rounded-full bg-[#14826D]" />
                    <span>10-Stage Live Case Tracker</span>
                  </div>
                  <div className="text-[10px] text-slate-500">Visa Invitation Ready</div>
                </div>

                {/* Bottom-Right Floating Telemetry Card */}
                <div className="hidden sm:block absolute bottom-4 right-4 rounded-xl border border-slate-200/80 bg-[#0B1F3A]/95 backdrop-blur-md px-3 py-2 text-white shadow-sm">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                    <Sparkles strokeWidth={1.35} className="w-3 h-3" />
                    <span>AI Clinical Triage</span>
                  </div>
                  <div className="text-[10px] text-slate-300">Sub-2s Report Summary</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Cost Comparison Strip */}
      <ProcedureCostComparisonBand />

      {/* 3. Featured Accredited Hospitals (3-Col High-Density Spec Grid) */}
      <section className="py-8 lg:py-10">
        <div className="container-custom space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                Verified Hospital Registry
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
                Featured Accredited Hospitals
              </h2>
            </div>
            <Link
              href="/hospitals"
              className="text-xs font-semibold text-[#0B5C4C] hover:text-[#14826D] inline-flex items-center gap-1"
            >
              <span>All 105 Hospitals</span>
              <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(featuredHospitals || []).map((h, idx) => (
              <div
                key={h.id}
                className="rounded-xl border border-slate-200/80 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <SmartMedicalImage
                    src={h.image_url || '/images/hospital-atrium.jpg'}
                    fallbackSrc="/images/hospital-atrium.jpg"
                    alt={h.name}
                    entityType="hospital"
                    aspectRatio="16/10"
                  />
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/hospital/${h.slug}`}
                          className="font-bold text-sm text-[#0B1F3A] hover:text-[#0B5C4C] line-clamp-1"
                        >
                          {h.name}
                        </Link>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <MapPin strokeWidth={1.35} className="w-3 h-3 text-[#0B5C4C]" />
                          <span>{h.city}, India</span>
                          <span>•</span>
                          <span>{h.bed_count || 650} Beds</span>
                        </div>
                      </div>
                      {h.public_rating && (
                        <span className="inline-flex items-center gap-0.5 rounded-md border border-slate-200/80 bg-[#FAFAF9] px-1.5 py-0.5 text-[11px] font-bold text-[#0B1F3A] shrink-0">
                          <Star strokeWidth={1.35} className="w-3 h-3 text-[#D99B26] fill-[#D99B26]" />
                          {h.public_rating}
                        </span>
                      )}
                    </div>

                    {/* Dense Spec Badges */}
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] border-t border-slate-100 pt-2.5">
                      <div className="rounded-lg bg-[#FAFAF9] border border-slate-200/60 p-1.5">
                        <span className="text-slate-400 block">Accreditation</span>
                        <span className="font-bold text-[#9A6B11]">
                          {Array.isArray(h.accreditations) && h.accreditations.length > 0
                            ? h.accreditations.slice(0, 2).join(' · ')
                            : 'JCI · NABH'}
                        </span>
                      </div>
                      <div className="rounded-lg bg-[#FAFAF9] border border-slate-200/60 p-1.5">
                        <span className="text-slate-400 block">Starting Pkg</span>
                        <PriceDisplay amountUsd={4200 + idx * 450} size="xs" className="text-[#0B5C4C]" />
                      </div>
                      <div className="rounded-lg bg-[#FAFAF9] border border-slate-200/60 p-1.5">
                        <span className="text-slate-400 block">Video Slot</span>
                        <span className="font-bold text-[#0B1F3A]">Tomorrow</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-3.5">
                  <HomeCardActions
                    id={h.id}
                    type="hospital"
                    name={h.name}
                    city={h.city}
                    accreditations={h.accreditations}
                    publicRating={h.public_rating}
                    imageUrl={h.image_url}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Specialists (3-Col Dense Spec Grid) */}
      <section className="py-8 lg:py-10 bg-white border-y border-slate-200/80">
        <div className="container-custom space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                Vetted Surgical Roster
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
                Senior Indian Specialists
              </h2>
            </div>
            <Link
              href="/doctors"
              className="text-xs font-semibold text-[#0B5C4C] hover:text-[#14826D] inline-flex items-center gap-1"
            >
              <span>All 104 Specialists</span>
              <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(featuredDoctors || []).map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <SmartMedicalImage
                      src={d.image_url || '/images/teleconsult-doctor.jpg'}
                      fallbackSrc="/images/teleconsult-doctor.jpg"
                      alt={d.full_name}
                      entityType="doctor"
                      aspectRatio="square"
                      wrapperClassName="w-14 h-14 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/doctor/${d.slug}`}
                        className="font-bold text-sm text-[#0B1F3A] hover:text-[#0B5C4C] line-clamp-1"
                      >
                        {d.full_name}
                      </Link>
                      <div className="text-xs font-medium text-[#0B5C4C] truncate">{d.specialty}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {d.hospital_affiliation_name || d.city}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="rounded-lg bg-white border border-slate-200/80 p-1.5">
                      <span className="text-slate-400 block">Experience</span>
                      <span className="font-bold text-[#0B1F3A]">{d.years_of_experience || 18}+ yrs</span>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200/80 p-1.5">
                      <span className="text-slate-400 block">Video Consult</span>
                      <PriceDisplay amountUsd={d.teleconsult_fee_usd || 45} size="xs" className="text-[#0B5C4C]" />
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200/80 p-1.5">
                      <span className="text-slate-400 block">Next Slot</span>
                      <span className="font-bold text-[#0B1F3A]">24–48h</span>
                    </div>
                  </div>
                </div>

                <HomeCardActions
                  id={d.id}
                  type="doctor"
                  name={d.full_name}
                  city={d.city}
                  specialty={d.specialty}
                  publicRating={d.public_rating}
                  imageUrl={d.image_url}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Teleconsult & Concierge Services Pair */}
      <section className="py-8 lg:py-10">
        <div className="container-custom grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5">
              <SmartMedicalImage
                src="/images/teleconsult-doctor.jpg"
                fallbackSrc="/images/teleconsult-doctor.jpg"
                alt="Video Second Opinion"
                entityType="scene"
                aspectRatio="4/3"
                wrapperClassName="rounded-lg"
              />
            </div>
            <div className="sm:col-span-7 space-y-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 px-2 py-0.5 text-[10px] font-bold text-[#0B5C4C]">
                <Video strokeWidth={1.35} className="w-3 h-3" />
                48h Second Opinion
              </span>
              <h3 className="text-base font-bold text-[#0B1F3A]">Pre-Travel Specialist Video Review</h3>
              <p className="text-xs text-slate-500 line-clamp-2">
                Confirm surgical necessity and treatment timelines directly with a senior specialist before booking flights.
              </p>
              <Link
                href="/second-opinion"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5C4C] hover:text-[#14826D]"
              >
                <span>Schedule Video Opinion</span>
                <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5">
              <SmartMedicalImage
                src="/images/concierge-arrival.jpg"
                fallbackSrc="/images/concierge-arrival.jpg"
                alt="Airport Pickup & Medical Visa Concierge"
                entityType="scene"
                aspectRatio="16/10"
                wrapperClassName="rounded-lg"
              />
            </div>
            <div className="sm:col-span-7 space-y-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 px-2 py-0.5 text-[10px] font-bold text-[#9A6B11]">
                <Plane strokeWidth={1.35} className="w-3 h-3" />
                Visa &amp; Airport Concierge
              </span>
              <h3 className="text-base font-bold text-[#0B1F3A]">e-Medical Visa &amp; Ground Reception</h3>
              <p className="text-xs text-slate-500 line-clamp-2">
                Official hospital visa invitation letters, Indian OTA flight comparison, and tarmac wheelchair reception.
              </p>
              <div className="flex items-center gap-4">
                <Link
                  href="/medical-visa"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5C4C] hover:text-[#14826D]"
                >
                  <span>Visa Checklist</span>
                  <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/book-flights"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:text-[#0B5C4C]"
                >
                  <span>Flights &amp; Stays</span>
                  <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 4-Step Patient Journey Ribbon */}
      <section className="py-8 bg-white border-t border-slate-200/80">
        <div className="container-custom space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A]">
              4-Step Patient Facilitation Workflow
            </h2>
            <Link
              href="/patient/cases"
              className="text-xs font-semibold text-[#0B5C4C] hover:underline"
            >
              Open Patient Portal →
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
            {[
              { step: '01', title: 'Upload Scans', desc: 'Encrypted vault + Groq clinical pre-summary', icon: Upload },
              { step: '02', title: 'Compare Verified Quotes', desc: 'Hidden-cost audit across JCI/NABH centers', icon: FileCheck2 },
              { step: '03', title: 'e-Medical Visa & Flight', desc: 'Official hospital letter & Indian OTA fares', icon: Plane },
              { step: '04', title: 'Surgery & Recovery', desc: 'Tarmac pickup, interpreter & post-op care', icon: HeartPulse },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg border border-slate-200/80 bg-white flex items-center justify-center text-[#0B5C4C] shrink-0">
                    <Icon strokeWidth={1.35} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-[#0B5C4C]">STEP {item.step}</div>
                    <div className="font-bold text-xs text-[#0B1F3A]">{item.title}</div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
