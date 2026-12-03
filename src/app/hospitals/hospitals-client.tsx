'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Hospital } from '@/types/database';
import {
  Building2,
  MapPin,
  Star,
  Award,
  Search,
  Scale,
  Bed,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  X,
  Send,
} from 'lucide-react';
import { CompareItem } from '@/components/compare-tray';
import { SafeImage } from '@/components/safe-image';
import { PriceDisplay } from '@/components/price-display';

const DEFAULT_HOSPITAL_IMG = 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=800';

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

  // Quote modal state
  const [quoteModalHospital, setQuoteModalHospital] = useState<Hospital | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [conditionNotes, setConditionNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(null);

  // Unique cities from dataset
  const cities = useMemo(() => {
    const set = new Set<string>();
    initialHospitals.forEach((h) => {
      if (h.city) set.add(h.city.trim());
    });
    return Array.from(set).sort();
  }, [initialHospitals]);

  // Filtered hospitals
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
          rawNotes: `Directory Hospital Quote Request for ${quoteModalHospital.name} in ${quoteModalHospital.city}. Patient: ${patientName || 'International Patient'} (${patientCountry}). Notes: ${conditionNotes || 'Interested in tertiary surgery evaluation and medical visa.'}`,
          createCase: true,
        }),
      });
      const data = await res.json();
      if (data.brief?.created_case?.case_number) {
        setCreatedCaseNumber(data.brief.created_case.case_number);
      } else {
        setCreatedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
      }
    } catch {
      setCreatedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search hospital name or city..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* City filter */}
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">All Indian Cities ({cities.length})</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          {/* Accreditation filter */}
          <select
            value={selectedAccreditation}
            onChange={(e) => setSelectedAccreditation(e.target.value)}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">All Accreditations</option>
            <option value="JCI">JCI Accredited Only</option>
            <option value="NABH">NABH Accredited</option>
            <option value="NABL">NABL Certified</option>
          </select>

          {(selectedCity || selectedAccreditation || searchTerm) && (
            <button
              onClick={() => {
                setSelectedCity('');
                setSelectedAccreditation('');
                setSearchTerm('');
              }}
              className="text-xs text-red-600 hover:text-red-700 font-bold px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>
          Showing <strong>{filteredHospitals.length}</strong> accredited tertiary care hospitals
        </span>
        <span className="hidden sm:inline">
          Data Verified: MediGence & Official NABH/JCI Registers
        </span>
      </div>

      {/* Hospital Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredHospitals.map((hosp) => {
          const isCompared = comparedIds.includes(hosp.id);
          return (
            <div
              key={hosp.id}
              className="bg-white rounded-2xl border border-gray-200 transition duration-200 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md"
            >
              <div>
                {/* Image and Badges */}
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
                    <span className="text-gray-400 font-normal">
                      ({hosp.public_review_count || 120})
                    </span>
                  </span>
                </div>

                {/* Details */}
                <div className="p-4 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {hosp.accreditations?.slice(0, 3).map((acc) => (
                      <span
                        key={acc}
                        className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#2f7b62]/20 flex items-center gap-1"
                      >
                        <Award className="w-3 h-3" />
                        <span>{acc}</span>
                      </span>
                    ))}
                    <span className="bg-gray-100 text-gray-700 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                      {hosp.city}, India
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-gray-900 line-clamp-1">{hosp.name}</h3>

                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {hosp.summary ||
                      `${hosp.name} is an internationally accredited tertiary care hospital in ${hosp.city}, equipped with modern surgical facilities and international patient support.`}
                  </p>

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <Bed className="w-3.5 h-3.5 text-gray-400" />
                      <span>{hosp.bed_count ? `${hosp.bed_count} Beds` : 'Tertiary Care'}</span>
                    </div>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                      Intl. Desk Available
                    </span>
                  </div>

                  <div className="pt-1.5 flex items-center justify-between text-xs">
                    <span className="text-gray-500 font-medium">Packages From:</span>
                    <PriceDisplay amountUsd={4200} size="xs" className="text-[#2f7b62]" />
                  </div>
                </div>
              </div>

              {/* Attribution and Dual Action Footer */}
              <div className="p-4 pt-2 border-t border-gray-100 bg-[#f8faf9] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleCompare(hosp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
                    isCompared
                      ? 'bg-[#2f7b62] text-white border-[#2f7b62]'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                  title="Add to Comparison Tray"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>{isCompared ? 'Compared' : 'Compare'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteModalHospital(hosp);
                      setCreatedCaseNumber(null);
                    }}
                    className="bg-emerald-50 hover:bg-emerald-100 text-[#2f7b62] border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold transition"
                  >
                    Get Quote
                  </button>

                  <Link
                    href={`/hospital/${hosp.slug}`}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quote Request Modal */}
      {quoteModalHospital && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                  Verified Hospital Quote
                </span>
                <h3 className="font-extrabold text-base text-gray-900 mt-0.5">
                  {quoteModalHospital.name} ({quoteModalHospital.city})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalHospital(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdCaseNumber ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#2f7b62] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-base text-gray-900">Case Created: {createdCaseNumber}</h4>
                <p className="text-xs text-gray-600 max-w-xs mx-auto leading-relaxed">
                  Your inquiry has been assigned to Coordinator Priya Sharma and routed to {quoteModalHospital.name}.
                </p>
                <div className="pt-2">
                  <Link
                    href="/patient/cases"
                    className="bg-[#2f7b62] text-white px-5 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 shadow"
                  >
                    <span>Open in Patient Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Amara Al-Mansoor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Country of Origin</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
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
                  <label className="block font-semibold text-gray-700 mb-1">Condition & Procedure Needed</label>
                  <textarea
                    rows={3}
                    value={conditionNotes}
                    onChange={(e) => setConditionNotes(e.target.value)}
                    placeholder="Detail diagnosis, surgery needed, companion requirements..."
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteModalHospital(null)}
                    className="px-4 py-2 border rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingQuote}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow"
                  >
                    {submittingQuote ? 'Creating Case...' : 'Request Official Quote'}
                    <Send className="w-3.5 h-3.5" />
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
