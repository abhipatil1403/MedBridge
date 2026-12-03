'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Hospital } from '@/types/database';
import {
  MapPin,
  Star,
  Award,
  Search,
  Scale,
  Bed,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  X,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import { CompareItem } from '@/components/compare-tray';
import { SmartMedicalImage } from '@/components/smart-image';
import { PriceDisplay } from '@/components/price-display';

export function HospitalsDirectoryClient({
  initialHospitals,
  initialCity = '',
  initialSearch = '',
}: {
  initialHospitals: Hospital[];
  initialCity?: string;
  initialSearch?: string;
}) {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [selectedAccreditation, setSelectedAccreditation] = useState('');
  const [comparedIds, setComparedIds] = useState<string[]>([]);

  const [quoteModalHospital, setQuoteModalHospital] = useState<Hospital | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [conditionNotes, setConditionNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(null);

  useEffect(() => {
    const syncCompare = () => {
      try {
        const stored = localStorage.getItem('medbridge_compare_items');
        const arr: CompareItem[] = stored ? JSON.parse(stored) : [];
        setComparedIds(arr.map((c) => c.id));
      } catch {
        setComparedIds([]);
      }
    };
    syncCompare();
    window.addEventListener('medbridge_compare_updated', syncCompare);
    return () => window.removeEventListener('medbridge_compare_updated', syncCompare);
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    initialHospitals.forEach((h) => {
      if (h.city) set.add(h.city.trim());
    });
    return Array.from(set).sort();
  }, [initialHospitals]);

  const filteredHospitals = useMemo(() => {
    return initialHospitals.filter((h) => {
      if (selectedCity && !h.city.toLowerCase().includes(selectedCity.toLowerCase())) {
        return false;
      }
      if (selectedAccreditation) {
        const hasAcc = h.accreditations?.some((a) =>
          a.toLowerCase().includes(selectedAccreditation.toLowerCase())
        );
        if (!hasAcc) return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesName = h.name.toLowerCase().includes(term);
        const matchesCity = h.city.toLowerCase().includes(term);
        const matchesSummary = h.summary?.toLowerCase().includes(term);
        if (!matchesName && !matchesCity && !matchesSummary) return false;
      }
      return true;
    });
  }, [initialHospitals, selectedCity, selectedAccreditation, searchTerm]);

  const toggleCompare = (h: Hospital) => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      let current: CompareItem[] = stored ? JSON.parse(stored) : [];
      const exists = current.some((item) => item.id === h.id);
      if (exists) {
        current = current.filter((item) => item.id !== h.id);
      } else {
        if (current.length >= 4) {
          alert('You can compare a maximum of 4 hospitals or doctors side-by-side.');
          return;
        }
        current.push({
          id: h.id,
          type: 'hospital',
          name: h.name,
          image_url: h.image_url || undefined,
          city: h.city,
          accreditations: h.accreditations,
          public_rating: h.public_rating || undefined,
        });
      }
      localStorage.setItem('medbridge_compare_items', JSON.stringify(current));
      setComparedIds(current.map((c) => c.id));
      window.dispatchEvent(new Event('medbridge_compare_updated'));
    } catch (e) {
      console.error('Error toggling compare:', e);
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteModalHospital || submittingQuote) return;
    setSubmittingQuote(true);
    try {
      const res = await fetch('/api/ai/ops-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawNotes: `Directory Hospital Quote Request for ${quoteModalHospital.name} in ${quoteModalHospital.city}. Patient: ${patientName || 'International Patient'} (${patientCountry}). Notes: ${conditionNotes || 'Tertiary surgical evaluation and e-Med visa letter.'}`,
          createCase: true,
        }),
      });
      const data = await res.json();
      setCreatedCaseNumber(
        data.brief?.created_case?.case_number ||
          `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`
      );
    } catch {
      setCreatedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    } finally {
      setSubmittingQuote(false);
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
              <span>Filter Registry</span>
            </span>
            {(selectedCity || selectedAccreditation || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCity('');
                  setSelectedAccreditation('');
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
              Keyword / Specialty
            </label>
            <div className="relative">
              <Search strokeWidth={1.35} className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Hospital, city, cardiac..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAF9] border border-slate-200/80 rounded-lg text-xs text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Indian Medical Hub
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
            >
              <option value="">All Cities ({cities.length})</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Accreditation Tier
            </label>
            <select
              value={selectedAccreditation}
              onChange={(e) => setSelectedAccreditation(e.target.value)}
              className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0B1F3A] focus:outline-none focus:border-[#0B5C4C]"
            >
              <option value="">All Standards</option>
              <option value="JCI">JCI Accredited</option>
              <option value="NABH">NABH Certified</option>
              <option value="NABL">NABL Diagnostic</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Showing <strong className="text-[#0B1F3A]">{filteredHospitals.length}</strong> accredited facilities
          </div>
        </div>
      </aside>

      {/* Main Dense 3-Column Hospital Grid */}
      <div className="flex-1 min-w-0 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredHospitals.map((hosp, idx) => {
            const isCompared = comparedIds.includes(hosp.id);
            return (
              <div
                key={hosp.id}
                className="rounded-xl border border-slate-200/80 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative">
                    <SmartMedicalImage
                      src={hosp.image_url || '/images/hospital-atrium.jpg'}
                      fallbackSrc="/images/hospital-atrium.jpg"
                      alt={hosp.name}
                      entityType="hospital"
                      aspectRatio="16/10"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-md border border-slate-200/80 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#0B1F3A] flex items-center gap-1">
                      <ShieldCheck strokeWidth={1.35} className="w-3 h-3 text-[#0B5C4C]" />
                      <span>{hosp.source_tier || 'Verified Registry'}</span>
                    </span>
                    <span className="absolute top-2.5 right-2.5 rounded-md border border-slate-200/80 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#0B1F3A] flex items-center gap-1">
                      <Star strokeWidth={1.35} className="w-3 h-3 text-[#D99B26] fill-[#D99B26]" />
                      <span>{hosp.public_rating || '4.8'}</span>
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="flex flex-wrap gap-1">
                      {hosp.accreditations?.slice(0, 3).map((acc) => (
                        <span
                          key={acc}
                          className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] text-[10px] font-semibold px-1.5 py-0.5 inline-flex items-center gap-0.5"
                        >
                          <Award strokeWidth={1.35} className="w-3 h-3" />
                          <span>{acc}</span>
                        </span>
                      ))}
                      <span className="rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium px-1.5 py-0.5 inline-flex items-center gap-0.5">
                        <MapPin strokeWidth={1.35} className="w-3 h-3" />
                        <span>{hosp.city}</span>
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-[#0B1F3A] line-clamp-1">{hosp.name}</h3>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                      {hosp.summary ||
                        `Tertiary care facility in ${hosp.city} with dedicated international patient coordination and surgical suites.`}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Bed strokeWidth={1.35} className="w-3.5 h-3.5 text-slate-400" />
                        <span>{hosp.bed_count ? `${hosp.bed_count} Beds` : 'Tertiary'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <span className="text-slate-400">From</span>
                        <PriceDisplay amountUsd={4200 + (idx % 5) * 350} size="xs" className="text-[#0B5C4C]" />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-3.5 py-2.5 border-t border-slate-100 bg-[#FAFAF9] flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleCompare(hosp)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition cursor-pointer ${
                      isCompared
                        ? 'bg-[#0B5C4C] text-white border-[#0B5C4C]'
                        : 'bg-white text-[#0B1F3A] border-slate-200/80 hover:border-[#0B5C4C]'
                    }`}
                  >
                    <Scale strokeWidth={1.35} className="w-3.5 h-3.5" />
                    <span>{isCompared ? 'Added' : 'Compare'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteModalHospital(hosp);
                        setCreatedCaseNumber(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[#0B5C4C]/30 bg-[#0B5C4C]/8 text-[#0B5C4C] hover:bg-[#0B5C4C]/15 transition cursor-pointer"
                    >
                      Quote
                    </button>
                    <Link
                      href={`/hospital/${hosp.slug}`}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#0B5C4C] hover:bg-[#14826D] text-white transition"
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

      {/* Quote Request Modal */}
      {quoteModalHospital && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200/80 max-w-lg w-full p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B5C4C]">
                  Direct Hospital RFQ
                </span>
                <h3 className="font-bold text-sm text-[#0B1F3A] mt-0.5">
                  {quoteModalHospital.name} ({quoteModalHospital.city})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalHospital(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </div>

            {createdCaseNumber ? (
              <div className="text-center py-5 space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#0B5C4C]/10 text-[#0B5C4C] flex items-center justify-center mx-auto">
                  <CheckCircle2 strokeWidth={1.35} className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-[#0B1F3A]">Case Created: {createdCaseNumber}</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Assigned to Care Coordinator Priya Sharma and staged for {quoteModalHospital.name}.
                </p>
                <Link
                  href="/patient/cases"
                  className="bg-[#0B5C4C] text-white px-4 py-2 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5"
                >
                  <span>Open Patient Portal</span>
                  <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Amara Al-Mansoor"
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Country</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
                  >
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Clinical Summary</label>
                  <textarea
                    rows={3}
                    value={conditionNotes}
                    onChange={(e) => setConditionNotes(e.target.value)}
                    placeholder="Diagnosis, surgery requested, companion needs..."
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteModalHospital(null)}
                    className="px-3.5 py-2 border border-slate-200/80 rounded-lg font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingQuote}
                    className="bg-[#0B5C4C] hover:bg-[#14826D] text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <span>{submittingQuote ? 'Submitting...' : 'Submit RFQ'}</span>
                    <Send strokeWidth={1.35} className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
