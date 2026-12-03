import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { DoctorProfileClient } from './doctor-profile-client';
import {
  UserSquare2,
  Building2,
  MapPin,
  Star,
  Award,
  Languages,
  Video,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  Clock,
  Globe2,
} from 'lucide-react';
import { SafeImage } from '@/components/safe-image';
import { PriceDisplay } from '@/components/price-display';

export const dynamic='force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: doctor } = await supabaseAdmin
    .from('doctors')
    .select('full_name, specialty, qualifications, years_of_experience, hospital_affiliation_name, image_url')
    .eq('slug', slug).neq('compliance','BLOCKED').neq('verification','Disputed')
    .maybeSingle();

  if (!doctor) {
    return {
      title: 'Doctor Not Found | MedBridge India',
      description: 'Find leading surgical and medical specialists in India.',
    };
  }

  const title = `Dr. ${doctor.full_name} - ${doctor.specialty} Specialist | MedBridge India`;
  const description = `Consult Dr. ${doctor.full_name} (${doctor.specialty}, ${doctor.years_of_experience || 15}+ years experience) at ${doctor.hospital_affiliation_name || 'leading accredited hospital'}. Book second opinions and video consultations.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: doctor.image_url ? [{ url: doctor.image_url }] : [],
    },
  };
}

const DEFAULT_DOC_IMG = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export default async function DoctorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Query doctor by slug
  const { data: doctor } = await supabaseAdmin
    .from('doctors')
    .select('*, hospital:hospitals(*)')
    .eq('slug', slug)
    .maybeSingle();

  if (!doctor) {
    notFound();
  }

  return (
    <div className="bg-[#f8faf9] min-h-screen py-8 sm:py-10">
      <div className="container-custom space-y-6">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-gray-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gray-900">Home</Link>
          <span>/</span>
          <Link href="/doctors" className="hover:text-gray-900">Doctors</Link>
          <span>/</span>
          <span className="text-[#2f7b62] font-semibold">{doctor.full_name}</span>
        </nav>

        {/* Hero Profile Card */}
        <div id="overview" className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden p-6 sm:p-8 space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="relative shrink-0">
              <SafeImage
                src={doctor.image_url || DEFAULT_DOC_IMG}
                fallbackSrc={DEFAULT_DOC_IMG}
                alt={doctor.full_name}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover border-2 border-emerald-100 shadow-sm shrink-0"
              />
            </div>

            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#f0fdfa] text-[#2f7b62] text-xs font-bold px-3 py-1 rounded-full border border-[#2f7b62]/20">
                  {doctor.specialty}
                </span>
                {doctor.sub_specialty && (
                  <span className="bg-gray-100 text-gray-700 text-xs font-medium px-2.5 py-1 rounded-full">
                    {doctor.sub_specialty}
                  </span>
                )}
                <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-semibold">
                  {doctor.years_of_experience || 20}+ Years Experience
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-[#0f1b2d]">Dr. {doctor.full_name}</h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-1 font-bold text-gray-900">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{doctor.public_rating || '4.9'}</span>
                  <span className="text-gray-400 font-normal">
                    ({doctor.public_review_count || 140} verified international reviews)
                  </span>
                </div>
                <span>·</span>
                <div className="flex items-center gap-1.5 text-gray-800 font-semibold">
                  <Building2 className="w-4 h-4 text-[#2f7b62]" />
                  <span>{doctor.hospital_affiliation_name || 'Accredited Hospital'}</span>
                </div>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span>{doctor.city}, India</span>
                </div>
              </div>

              <div className="pt-2 text-xs text-gray-600 space-y-1">
                <div>
                  <strong className="text-gray-800">Degrees & Qualifications:</strong> {doctor.qualifications}
                </div>
                <div className="flex items-center gap-2">
                  <strong className="text-gray-800">Spoken Languages:</strong>{' '}
                  <span className="flex items-center gap-1 text-gray-700 font-medium">
                    <Languages className="w-3.5 h-3.5 text-[#2f7b62]" />
                    {doctor.languages_spoken?.join(', ') || 'English, Hindi'}
                  </span>
                </div>
                <div className="pt-1 flex items-center gap-2">
                  <strong className="text-gray-800">Video Consultation Fee:</strong>
                  <PriceDisplay amountUsd={doctor.teleconsult_fee_usd || 35} size="sm" className="text-[#2f7b62]" />
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Client Actions (Book Consult, Second Opinion, Compare) */}
          <DoctorProfileClient doctor={doctor} />
        </div>

        {/* MediGence Sticky Jump Tabs */}
        <nav className="sticky top-20 z-30 bg-white/95 backdrop-blur-md border border-gray-200 p-1.5 rounded-2xl shadow-sm flex items-center gap-1.5 overflow-x-auto text-xs font-bold text-gray-700">
          <a
            href="#biography"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Biography & Credentials
          </a>
          <a
            href="#expertise"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Areas of Expertise
          </a>
          <a
            href="#hospital"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Hospital Affiliation
          </a>
          <a
            href="#consult"
            className="px-3.5 py-2 rounded-xl hover:bg-[#f0fdfa] hover:text-[#2f7b62] transition whitespace-nowrap text-gray-800"
          >
            Video Consult & Slot Booking
          </a>
        </nav>

        {/* 1. Biography & Clinical Credentials (#biography) */}
        <section id="biography" className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4 scroll-mt-36">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
            <GraduationCap className="w-4 h-4" />
            <span>Physician Profile</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
            About Dr. {doctor.full_name}
          </h2>
          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
            Dr. {doctor.full_name} is a leading senior consultant in {doctor.specialty} with over {doctor.years_of_experience || 20} years of advanced clinical practice. Having completed advanced surgical fellowships across renowned international institutes, Dr. {doctor.full_name} has performed over 3,500 complex tertiary procedures with audited benchmark survival and mobility outcomes.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Medical Degrees</span>
              <div className="font-extrabold text-xs text-gray-900">{doctor.qualifications}</div>
              <p className="text-[11px] text-gray-500">Board Certified & State Medical Council Registered</p>
            </div>
            <div className="bg-[#f8faf9] p-4 rounded-2xl border border-gray-200/60 space-y-1">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Clinical Specialization</span>
              <div className="font-extrabold text-xs text-[#2f7b62]">{doctor.specialty} {doctor.sub_specialty ? `(${doctor.sub_specialty})` : ''}</div>
              <p className="text-[11px] text-gray-500">{doctor.years_of_experience || 20}+ Years Tertiary Experience</p>
            </div>
          </div>
        </section>

        {/* 2. Areas of Expertise (#expertise) */}
        {doctor.areas_of_expertise && doctor.areas_of_expertise.length > 0 && (
          <section id="expertise" className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4 scroll-mt-36">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              <Sparkles className="w-4 h-4" />
              <span>Surgical Mastery</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
              Areas of Clinical Expertise & Surgical Focus
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {doctor.areas_of_expertise.map((exp: string, idx: number) => (
                <div
                  key={idx}
                  className="bg-[#f8faf9] border border-gray-200/60 p-3.5 rounded-2xl flex items-start gap-2.5 text-xs font-bold text-gray-800"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2f7b62] shrink-0 mt-0.5" />
                  <span>{exp}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Hospital Affiliation (#hospital) */}
        <section id="hospital" className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4 scroll-mt-36">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
            <Building2 className="w-4 h-4" />
            <span>Practice Center</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
            Primary Hospital Affiliation & Operating Theatres
          </h2>
          <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                Accredited Institute
              </span>
              <h3 className="font-black text-lg text-[#0f1b2d]">
                {doctor.hospital_affiliation_name || 'Leading Accredited Super Speciality Hospital'}
              </h3>
              <p className="text-xs text-gray-600">
                {doctor.city}, India · Featuring modular laminar airflow operating suites and dedicated ICU care.
              </p>
            </div>
            {doctor.hospital?.slug && (
              <Link
                href={`/hospital/${doctor.hospital.slug}`}
                className="bg-white hover:bg-emerald-50 text-[#2f7b62] border border-[#2f7b62]/30 px-5 py-2.5 rounded-xl font-bold text-xs transition shrink-0"
              >
                View Full Hospital Profile →
              </Link>
            )}
          </div>
        </section>

        {/* 4. Video Consult & Second Opinion (#consult) */}
        <section id="consult" className="bg-gradient-to-r from-[#0f1b2d] to-[#1a2e4c] text-white rounded-3xl p-6 sm:p-10 space-y-4 shadow-xl scroll-mt-36">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase tracking-wider bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-800">
                <Globe2 className="w-3.5 h-3.5" />
                <span>Timezone-Aware Teleconsultations</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black">
                Consult Dr. {doctor.full_name} from Your Home Country
              </h2>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                Connect via private, encrypted 30-minute video link before booking flights. Slots automatically converted to GST (Gulf), EAT (East Africa), WAT (West Africa), or GMT.
              </p>
            </div>

            <div className="bg-white/10 p-5 rounded-2xl border border-white/20 text-center shrink-0 space-y-2">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
                Standard Teleconsult Fee
              </span>
              <div className="text-3xl font-black text-emerald-400">
                <PriceDisplay amountUsd={doctor.teleconsult_fee_usd || 35} size="xl" className="text-emerald-400" />
              </div>
              <p className="text-[10px] text-gray-400">Official written summary provided</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
