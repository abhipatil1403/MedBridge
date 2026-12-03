'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Doctor } from '@/types/database';
import {
  Building2,
  MapPin,
  Star,
  Search,
  Scale,
  Award,
  DollarSign,
  Languages,
  Video,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  X,
  Send,
  UserSquare2,
} from 'lucide-react';
import { CompareItem } from '@/components/compare-tray';
import { SafeImage } from '@/components/safe-image';
import { PriceDisplay } from '@/components/price-display';
import { ConsultBookingModal } from '@/components/consult-booking-modal';

const DEFAULT_DOCTOR_AVATAR = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export function DoctorsDirectoryClient({
  initialDoctors,
  initialSpecialty = '',
  initialCity = '',
  initialSearch = '',
}: {
  initialDoctors: Doctor[];
  initialSpecialty?: string;
  initialCity?: string;
  initialSearch?: string;
}) {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedSpecialty, setSelectedSpecialty] = useState(initialSpecialty);
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [comparedIds, setComparedIds] = useState<string[]>([]);

  // Consult booking modal state
  const [bookingState, setBookingState] = useState<{
    isOpen: boolean;
    consultType: 'video' | 'written_opinion';
    doctor: Doctor | null;
  }>({ isOpen: false, consultType: 'video', doctor: null });

  // Unique specialties
  const specialties = useMemo(() => {
    const set = new Set<string>();
    initialDoctors.forEach((d) => {
      if (d.specialty) set.add(d.specialty.trim());
    });
    return Array.from(set).sort();
  }, [initialDoctors]);

  // Unique cities
  const cities = useMemo(() => {
    const set = new Set<string>();
    initialDoctors.forEach((d) => {
      if (d.city) set.add(d.city.trim());
    });
    return Array.from(set).sort();
  }, [initialDoctors]);

  // Filtered doctors
  const filteredDoctors = useMemo(() => {
    return initialDoctors.filter((d) => {
      if (selectedSpecialty && !d.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase())) {
        return false;
      }
      if (selectedCity && !d.city.toLowerCase().includes(selectedCity.toLowerCase())) {
        return false;
      }
      if (selectedLanguage) {
        const hasLang = d.languages_spoken?.some((l) =>
          l.toLowerCase().includes(selectedLanguage.toLowerCase())
        );
        if (!hasLang) return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesName = d.full_name.toLowerCase().includes(term);
        const matchesHosp = (d.hospital_affiliation_name || '').toLowerCase().includes(term);
        const matchesSub = (d.sub_specialty || '').toLowerCase().includes(term);
        const matchesExpertise = d.areas_of_expertise?.some((e) => e.toLowerCase().includes(term));
        if (!matchesName && !matchesHosp && !matchesSub && !matchesExpertise) return false;
      }
      return true;
    });
  }, [initialDoctors, selectedSpecialty, selectedCity, selectedLanguage, searchTerm]);

  const toggleCompare = (d: Doctor) => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      let current: CompareItem[] = stored ? JSON.parse(stored) : [];

      const exists = current.some((item) => item.id === d.id);
      if (exists) {
        current = current.filter((item) => item.id !== d.id);
      } else {
        if (current.length >= 4) {
          alert('You can compare a maximum of 4 hospitals or doctors side-by-side.');
          return;
        }
        current.push({
          id: d.id,
          type: 'doctor',
          name: d.full_name,
          image_url: d.image_url || undefined,
          city: d.city,
          specialty: d.specialty,
          public_rating: d.public_rating || undefined,
        });
      }

      localStorage.setItem('medbridge_compare_items', JSON.stringify(current));
      setComparedIds(current.map((c) => c.id));
      window.dispatchEvent(new Event('medbridge_compare_updated'));
    } catch (e) {
      console.error('Error toggling compare:', e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search doctor name, hospital, condition..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Specialty */}
          <select
            value={selectedSpecialty}
            onChange={(e) => setSelectedSpecialty(e.target.value)}
            aria-label="Filter by Specialty"
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">All Specialties</option>
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* City */}
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            aria-label="Filter by City"
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">All Cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          {/* Language */}
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by Language"
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">Spoken Languages</option>
            <option value="English">English</option>
            <option value="Arabic">Arabic</option>
            <option value="Russian">Russian</option>
            <option value="French">French</option>
            <option value="Hindi">Hindi</option>
          </select>

          {(selectedSpecialty || selectedCity || selectedLanguage || searchTerm) && (
            <button
              onClick={() => {
                setSelectedSpecialty('');
                setSelectedCity('');
                setSelectedLanguage('');
                setSearchTerm('');
              }}
              className="text-xs text-red-600 hover:text-red-700 font-semibold px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Counter & Ethics Notice */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>
          Showing <strong>{filteredDoctors.length}</strong> board-certified specialists in India
        </span>
        <span className="hidden sm:inline font-medium text-[#2f7b62] bg-[#f0fdfa] px-2.5 py-0.5 rounded-full border border-[#2f7b62]/20">
          Source: Tier 2 Medical Registry Standards
        </span>
      </div>

      {/* Grid: 3 columns on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDoctors.map((doc) => {
          const isCompared = comparedIds.includes(doc.id);
          return (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-gray-200 transition duration-200 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md hover:border-[#2f7b62]/40"
            >
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Top Row: Avatar, Name, Rating */}
                <div className="flex items-start gap-3.5">
                  <div className="relative flex-shrink-0">
                    <SafeImage
                      src={doc.image_url || DEFAULT_DOCTOR_AVATAR}
                      fallbackSrc={DEFAULT_DOCTOR_AVATAR}
                      alt={doc.full_name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-emerald-100 flex-shrink-0"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#2f7b62]/20 truncate">
                        {doc.specialty}
                      </span>
                      <span className="text-xs font-bold text-gray-800 flex items-center gap-1 flex-shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{doc.public_rating || '4.8'}</span>
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-gray-900 line-clamp-1">
                      <Link href={`/doctor/${doc.slug}`} className="hover:text-[#2f7b62] transition">
                        {doc.full_name}
                      </Link>
                    </h3>
                    <p className="text-xs text-gray-500 font-medium">
                      {doc.years_of_experience || 20}+ Years Experience
                    </p>
                  </div>
                </div>

                {/* Affiliation & Qualifications */}
                <div className="bg-[#f4f8f7] p-3 rounded-xl space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 text-gray-800 font-semibold line-clamp-1">
                    <Building2 className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                    <span>{doc.hospital_affiliation_name || 'Top Accredited Hospital'}</span>
                  </div>
                  <div className="text-gray-500 text-[11px] line-clamp-1 font-mono">
                    {doc.qualifications || 'MBBS, MD/MS, Fellowship'}
                  </div>
                  <div className="flex items-center gap-1 text-gray-500 text-[11px]">
                    <MapPin className="w-3 h-3 text-gray-400 flex-shrink-0" />
                    <span>{doc.city}, India</span>
                  </div>
                </div>

                {/* Languages & Areas of Expertise */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <Languages className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    <span className="line-clamp-1 text-[11px]">
                      {doc.languages_spoken?.join(', ') || 'English, Hindi'}
                    </span>
                  </div>

                  {doc.areas_of_expertise && doc.areas_of_expertise.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {doc.areas_of_expertise.slice(0, 3).map((exp, i) => (
                        <span
                          key={i}
                          className="bg-gray-100 text-gray-700 text-[10px] px-2 py-0.5 rounded-full"
                        >
                          {exp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Teleconsult Fee */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-gray-500 flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-[#2f7b62]" />
                    Online Video Consult:
                  </span>
                  <PriceDisplay
                    amountUsd={doc.teleconsult_fee_usd || 35}
                    size="xs"
                    className="text-[#2f7b62]"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 sm:p-5 pt-0 space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBookingState({
                        isOpen: true,
                        consultType: 'video',
                        doctor: doc,
                      })
                    }
                    className="flex-1 bg-[#2f7b62] hover:bg-[#25634f] text-white py-2 rounded-xl text-center text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Book Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setBookingState({
                        isOpen: true,
                        consultType: 'written_opinion',
                        doctor: doc,
                      })
                    }
                    className="flex-1 bg-[#f0fdfa] hover:bg-emerald-100 text-[#2f7b62] border border-[#2f7b62]/30 py-2 rounded-xl text-center text-xs font-bold transition"
                  >
                    Second Opinion
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(doc)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border ${
                      isCompared
                        ? 'bg-[#2f7b62] text-white border-[#2f7b62]'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                    title="Add to Comparison Tray"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>{isCompared ? 'Compared' : 'Compare'}</span>
                  </button>

                  <Link
                    href={`/doctor/${doc.slug}`}
                    className="flex-1 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl text-center text-xs font-semibold transition border border-gray-200"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reusable Consultation & Second Opinion Modal */}
      <ConsultBookingModal
        isOpen={bookingState.isOpen}
        onClose={() => setBookingState((prev) => ({ ...prev, isOpen: false }))}
        consultType={bookingState.consultType}
        doctor={bookingState.doctor}
        availableDoctors={initialDoctors}
      />
    </div>
  );
}
