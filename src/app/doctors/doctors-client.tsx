'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Doctor } from '@/types/database';
import {
  Building2,
  MapPin,
  Star,
  Search,
  Scale,
  Languages,
  Video,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import { CompareItem } from '@/components/compare-tray';
import { SmartMedicalImage } from '@/components/smart-image';
import { PriceDisplay } from '@/components/price-display';
import { ConsultBookingModal } from '@/components/consult-booking-modal';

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

  const [bookingState, setBookingState] = useState<{
    isOpen: boolean;
    consultType: 'video' | 'written_opinion';
    doctor: Doctor | null;
  }>({ isOpen: false, consultType: 'video', doctor: null });

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem('medbridge_compare_items');
        const arr: CompareItem[] = stored ? JSON.parse(stored) : [];
        setComparedIds(arr.map((c) => c.id));
      } catch {
        setComparedIds([]);
      }
    };
    sync();
    window.addEventListener('medbridge_compare_updated', sync);
    return () => window.removeEventListener('medbridge_compare_updated', sync);
  }, []);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    initialDoctors.forEach((d) => {
      if (d.specialty) set.add(d.specialty.trim());
    });
    return Array.from(set).sort();
  }, [initialDoctors]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    initialDoctors.forEach((d) => {
      if (d.city) set.add(d.city.trim());
    });
    return Array.from(set).sort();
  }, [initialDoctors]);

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
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Sticky Left Filter Rail (w-64 border-r border-slate-200/80) */}
      <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-20 lg:border-r lg:border-slate-200/80 lg:pr-5 space-y-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-bold text-[#0B1F3A] flex items-center gap-1.5">
              <SlidersHorizontal strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
              <span>Filter Specialists</span>
            </span>
            {(selectedSpecialty || selectedCity || selectedLanguage || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSpecialty('');
                  setSelectedCity('');
                  setSelectedLanguage('');
                  setSearchTerm('');
                }}
                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Search Name / Hospital
            </label>
            <div className="relative">
              <Search strokeWidth={1.35} className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Doctor, hospital, procedure..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAF9] border border-slate-200/80 rounded-lg text-xs text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Specialty
            </label>
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
            >
              <option value="">All Specialties ({specialties.length})</option>
              {specialties.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              City
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
            >
              <option value="">All Cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Spoken Language
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
            >
              <option value="">Any Language</option>
              <option value="English">English</option>
              <option value="Arabic">Arabic</option>
              <option value="Russian">Russian</option>
              <option value="French">French</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Showing <strong className="text-[#0B1F3A]">{filteredDoctors.length}</strong> specialists
          </div>
        </div>
      </aside>

      {/* Main Dense 3-Column Specialist Grid */}
      <div className="flex-1 min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDoctors.map((doc) => {
            const isCompared = comparedIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200/80 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <SmartMedicalImage
                      src={doc.image_url || '/images/teleconsult-doctor.jpg'}
                      fallbackSrc="/images/teleconsult-doctor.jpg"
                      alt={doc.full_name}
                      entityType="doctor"
                      aspectRatio="square"
                      wrapperClassName="w-14 h-14 rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] text-[10px] font-semibold px-1.5 py-0.5 truncate">
                          {doc.specialty}
                        </span>
                        <span className="text-[11px] font-bold text-[#0B1F3A] flex items-center gap-0.5 shrink-0">
                          <Star strokeWidth={1.35} className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                          {doc.public_rating || '4.8'}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#0B1F3A] line-clamp-1">
                        <Link href={`/doctor/${doc.slug}`} className="hover:text-[#0B5C4C]">
                          {doc.full_name}
                        </Link>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {doc.years_of_experience || 20}+ yrs · {doc.qualifications || 'MBBS, MS, MCh'}
                      </p>
                    </div>
                  </div>

                  {/* Dense Key-Value Spec Block */}
                  <div className="rounded-lg border border-slate-200/60 bg-[#FAFAF9] p-2.5 space-y-1 text-[11px]">
                    <div className="flex items-center gap-1.5 text-[#0B1F3A] font-semibold line-clamp-1">
                      <Building2 strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C] shrink-0" />
                      <span className="truncate">{doc.hospital_affiliation_name || 'Accredited Hospital'}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin strokeWidth={1.35} className="w-3 h-3" />
                        {doc.city}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                        <Languages strokeWidth={1.35} className="w-3 h-3" />
                        {doc.languages_spoken?.slice(0, 2).join(', ') || 'English'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <ShieldCheck strokeWidth={1.35} className="w-3 h-3 text-[#D99B26]" />
                      {doc.source_tier || 'Verified Registry'}
                    </span>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 mr-1">Video:</span>
                      <PriceDisplay
                        amountUsd={doc.teleconsult_fee_usd || 35}
                        size="xs"
                        className="text-[#0B5C4C]"
                      />
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-3.5 py-2.5 border-t border-slate-100 bg-[#FAFAF9] space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBookingState({ isOpen: true, consultType: 'video', doctor: doc })
                      }
                      className="bg-[#0B5C4C] hover:bg-[#14826D] text-white py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                    >
                      <Video strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span>Book Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBookingState({ isOpen: true, consultType: 'written_opinion', doctor: doc })
                      }
                      className="bg-white hover:bg-slate-50 text-[#0B5C4C] border border-[#0B5C4C]/30 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                    >
                      Second Opinion
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(doc)}
                      className={`py-1 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border transition cursor-pointer ${
                        isCompared
                          ? 'bg-[#0B5C4C] text-white border-[#0B5C4C]'
                          : 'bg-white text-slate-700 border-slate-200/80 hover:border-[#0B5C4C]'
                      }`}
                    >
                      <Scale strokeWidth={1.35} className="w-3 h-3" />
                      <span>{isCompared ? 'Compared' : 'Compare'}</span>
                    </button>
                    <Link
                      href={`/doctor/${doc.slug}`}
                      className="py-1 rounded-lg text-[11px] font-semibold text-center bg-white border border-slate-200/80 text-[#0B1F3A] hover:border-[#0B5C4C] transition"
                    >
                      Profile
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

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
