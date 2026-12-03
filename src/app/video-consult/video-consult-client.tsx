'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Video,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Search,
  Building2,
  MapPin,
  Star,
  FileText,
  Languages,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { Doctor } from '@/types/database';
import { PriceDisplay } from '@/components/price-display';
import { SafeImage } from '@/components/safe-image';
import { ConsultBookingModal } from '@/components/consult-booking-modal';

const DEFAULT_DOC_IMG =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export function VideoConsultClient({
  doctors,
  initialDoctorId = '',
}: {
  doctors: Doctor[];
  initialDoctorId?: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(() => {
    if (initialDoctorId) {
      return doctors.find((d) => d.id === initialDoctorId) || null;
    }
    return null;
  });
  const [isModalOpen, setIsModalOpen] = useState(Boolean(initialDoctorId));

  // Extract unique specialties & cities
  const specialties = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => {
      if (d.specialty) set.add(d.specialty.trim());
    });
    return Array.from(set).sort();
  }, [doctors]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => {
      if (d.city) set.add(d.city.trim());
    });
    return Array.from(set).sort();
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      if (selectedSpecialty && !doc.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase())) {
        return false;
      }
      if (selectedCity && !doc.city.toLowerCase().includes(selectedCity.toLowerCase())) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = doc.full_name.toLowerCase().includes(q);
        const matchesHosp = (doc.hospital_affiliation_name || '').toLowerCase().includes(q);
        const matchesSub = (doc.sub_specialty || '').toLowerCase().includes(q);
        const matchesExp = doc.areas_of_expertise?.some((e) => e.toLowerCase().includes(q));
        if (!matchesName && !matchesHosp && !matchesSub && !matchesExp) return false;
      }
      return true;
    });
  }, [doctors, selectedSpecialty, selectedCity, searchQuery]);

  const openBooking = (doc: Doctor) => {
    setSelectedDoctor(doc);
    setIsModalOpen(true);
  };

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10 lg:py-12">
      <div className="container-custom space-y-10">
        {/* 1. Hero Banner */}
        <section className="bg-[#0f1b2d] text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-xl border border-gray-800">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#2f7b62]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
              <Video className="w-3.5 h-3.5 text-emerald-300" />
              <span>Direct Teleconsultation with Chief Surgeons</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Live Video Consultations with <br />
              <span className="text-[#2f7b62]">India&apos;s Top Medical Specialists</span>
            </h1>

            <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-2xl">
              Connect one-on-one from the comfort of your home with board-certified department heads at Apollo, Medanta, Fortis, Max, and Manipal. Discuss treatment plans, surgical suitability, and recovery timelines before booking flights.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-gray-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Transparent Fees from <PriceDisplay amountUsd={35} size="xs" className="font-bold text-white ml-1" /></span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>30-Minute In-Depth Video Session</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Complimentary Arabic & Russian Interpreters</span>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openBooking(doctors[0])}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-7 py-3.5 rounded-xl font-bold text-sm flex items-center gap-2 transition shadow-lg"
              >
                <span>Book Instant Video Call</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/second-opinion"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3.5 rounded-xl font-semibold text-sm transition"
              >
                Need 48h Written Review Instead?
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Interactive Search & Filters Strip */}
        <section className="bg-white rounded-2xl p-5 border border-gray-200 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Search Input */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search specialist name, surgical condition, or hospital..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              />
            </div>

            {/* Specialty Filter */}
            <div className="sm:col-span-4">
              <select
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2.5 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              >
                <option value="">All Specialties ({specialties.length})</option>
                {specialties.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            {/* City Filter */}
            <div className="sm:col-span-3">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2.5 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
              >
                <option value="">All Cities ({cities.length})</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* 3. Doctors Video Consult Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Showing <strong className="text-gray-900">{filteredDoctors.length}</strong> available specialists for online consultation</span>
            {(selectedSpecialty || selectedCity || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedSpecialty('');
                  setSelectedCity('');
                  setSearchQuery('');
                }}
                className="text-[#2f7b62] font-semibold underline"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <SafeImage
                      src={doc.image_url || DEFAULT_DOC_IMG}
                      fallbackSrc={DEFAULT_DOC_IMG}
                      alt={doc.full_name}
                      className="w-16 h-16 rounded-2xl object-cover border border-emerald-100 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-[#2f7b62] px-2 py-0.5 rounded-md border border-emerald-100">
                        {doc.specialty}
                      </span>
                      <h3 className="font-extrabold text-sm text-gray-900 mt-1 truncate">
                        Dr. {doc.full_name}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate">
                        {doc.years_of_experience || 20}+ Yrs · {doc.qualifications}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-gray-600 mt-0.5">
                        <Building2 className="w-3 h-3 text-[#2f7b62]" />
                        <span className="truncate">{doc.hospital_affiliation_name || 'Accredited Hospital'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600 pt-1">
                    <div className="flex items-center gap-1 font-bold text-gray-900">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{doc.public_rating || '4.8'}</span>
                      <span className="text-gray-400 font-normal">({doc.public_review_count || 120})</span>
                    </div>
                    <span>·</span>
                    <div className="flex items-center gap-1">
                      <Languages className="w-3 h-3 text-gray-400" />
                      <span className="truncate">{doc.languages_spoken?.slice(0, 2).join(', ') || 'English, Hindi'}</span>
                    </div>
                  </div>

                  {doc.areas_of_expertise && doc.areas_of_expertise.length > 0 && (
                    <div className="flex flex-wrap gap-1 text-[10px] text-gray-600 pt-1">
                      {doc.areas_of_expertise.slice(0, 3).map((exp, i) => (
                        <span key={i} className="bg-gray-100 px-2 py-0.5 rounded-md">
                          {exp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-gray-400 block font-medium">Video Consultation</span>
                    <PriceDisplay amountUsd={doc.teleconsult_fee_usd || 35} size="sm" className="font-black text-[#2f7b62]" />
                  </div>

                  <button
                    type="button"
                    onClick={() => openBooking(doc)}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Book Video</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Ethics Notice */}
        <section className="bg-gray-100/70 border border-gray-200 rounded-2xl p-5 text-xs text-gray-500 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-gray-700">
            <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
            <span>Indian Medical Council Telemedicine Regulations 2002</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            All teleconsultations are scheduled via secure encrypted video sessions complying with NMC Telemedicine Practice Guidelines. The consultation fee is credited directly toward hospital treatment upon physical arrival in India.
          </p>
        </section>
      </div>

      {/* Booking Modal */}
      <ConsultBookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        consultType="video"
        doctor={selectedDoctor}
        availableDoctors={doctors}
      />
    </div>
  );
}
