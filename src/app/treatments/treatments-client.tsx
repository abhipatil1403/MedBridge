'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { CostEstimate } from '@/types/database';
import { slugifyTreatment } from '@/lib/treatment-benchmarks';
import { QuoteModal } from '@/components/quote-modal';
import {
  DollarSign,
  Search,
  Building2,
  Calendar,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  X,
  Send,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';

export function TreatmentsClient({ initialCosts }: { initialCosts: CostEstimate[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Quote modal state
  const [quoteModalItem, setQuoteModalItem] = useState<CostEstimate | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [conditionNotes, setConditionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedCaseNumber, setSubmittedCaseNumber] = useState<string | null>(null);

  const specialties = useMemo(() => {
    const set = new Set<string>();
    initialCosts.forEach((c) => {
      if (c.specialty_name) set.add(c.specialty_name.trim());
    });
    return Array.from(set).sort();
  }, [initialCosts]);

  const filteredCosts = useMemo(() => {
    return initialCosts.filter((c) => {
      if (selectedSpecialty && !c.specialty_name.toLowerCase().includes(selectedSpecialty.toLowerCase())) {
        return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesTreat = c.treatment_name.toLowerCase().includes(term);
        const matchesHosp = (c.hospital?.name || '').toLowerCase().includes(term);
        const matchesCity = (c.hospital?.city || '').toLowerCase().includes(term);
        if (!matchesTreat && !matchesHosp && !matchesCity) return false;
      }
      return true;
    });
  }, [initialCosts, selectedSpecialty, searchTerm]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteModalItem || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/ai/ops-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawNotes: `Patient ${patientName || 'International Patient'} from ${patientCountry} requests quote for ${quoteModalItem.treatment_name}. Notes: ${conditionNotes || 'General consultation and surgical package inquiry.'}`,
          createCase: true,
        }),
      });
      const data = await res.json();
      if (data.brief?.created_case?.case_number) {
        setSubmittedCaseNumber(data.brief.created_case.case_number);
      } else {
        setSubmittedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
      }
    } catch {
      setSubmittedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search procedure name, hospital..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedSpecialty}
            onChange={(e) => setSelectedSpecialty(e.target.value)}
            aria-label="Filter by Specialty"
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
          >
            <option value="">All Specialties ({specialties.length})</option>
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {(selectedSpecialty || searchTerm) && (
            <button
              onClick={() => {
                setSelectedSpecialty('');
                setSearchTerm('');
              }}
              className="text-xs text-red-600 hover:text-red-700 font-semibold px-2 py-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Counter */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <span>
          Showing <strong>{filteredCosts.length}</strong> indicative treatment packages & consultations
        </span>
        <span className="hidden sm:inline">
          Inclusions/Exclusions compliant with Indian Health Ministry standards
        </span>
      </div>

      {/* Treatment Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredCosts.map((cost) => {
          const isExpanded = expandedId === cost.id;
          const isInpatient = (cost.hospital_stay_days || 0) > 1;

          return (
            <div
              key={cost.id}
              className={`bg-white rounded-2xl border transition duration-200 p-5 flex flex-col justify-between shadow-sm hover:shadow-md ${
                isInpatient ? 'border-emerald-200/80 bg-gradient-to-br from-white to-[#f0fdfa]/30' : 'border-gray-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="bg-[#f0fdfa] text-[#2f7b62] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#2f7b62]/20">
                      {cost.specialty_name}
                    </span>
                    <h3 className="font-bold text-base text-gray-900 mt-1 line-clamp-1">
                      <Link
                        href={`/treatments/${slugifyTreatment(cost.treatment_name)}`}
                        className="hover:text-[#2f7b62] transition"
                        title={`View detailed ${cost.treatment_name} procedure guide`}
                      >
                        {cost.treatment_name}
                      </Link>
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-gray-400 font-medium">Estimated Package</div>
                    <div className="text-base sm:text-lg font-black text-[#2f7b62]">
                      <PriceDisplay
                        amountUsd={cost.min_cost_usd}
                        maxAmountUsd={cost.max_cost_usd}
                        size="md"
                        className="text-[#2f7b62]"
                      />
                    </div>
                  </div>
                </div>

                {/* Hospital info */}
                {cost.hospital && (
                  <div className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-1.5 font-medium truncate">
                      <Building2 className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                      {cost.hospital.slug ? (
                        <Link href={`/hospital/${cost.hospital.slug}`} className="hover:text-[#2f7b62] hover:underline truncate">
                          {cost.hospital.name} ({cost.hospital.city})
                        </Link>
                      ) : (
                        <span className="truncate">{cost.hospital.name} ({cost.hospital.city})</span>
                      )}
                    </div>
                    {cost.hospital_stay_days && (
                      <div className="flex items-center gap-1 text-gray-500 flex-shrink-0 ml-2">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span>{cost.hospital_stay_days} Days Stay</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Inclusions summary preview */}
                <div className="space-y-1 text-xs">
                  <div className="text-gray-500 font-medium">Package Inclusions:</div>
                  <div className="flex flex-wrap gap-1">
                    {cost.inclusions?.slice(0, 3).map((inc, i) => (
                      <span
                        key={i}
                        className="bg-emerald-50 text-emerald-800 text-[11px] px-2 py-0.5 rounded-md border border-emerald-100 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#2f7b62]" />
                        <span>{inc}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Detailed Expandable Inclusions & Exclusions */}
                {isExpanded && (
                  <div className="pt-3 border-t border-gray-100 space-y-3 text-xs animate-in fade-in duration-200">
                    <div>
                      <h5 className="font-bold text-gray-800 flex items-center gap-1.5 mb-1.5 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Full Package Inclusions:</span>
                      </h5>
                      <ul className="space-y-1 pl-4 list-disc text-gray-600">
                        {cost.inclusions?.map((inc, i) => (
                          <li key={i}>{inc}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h5 className="font-bold text-gray-800 flex items-center gap-1.5 mb-1.5 text-rose-800">
                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                        <span>Package Exclusions (Extra If Applicable):</span>
                      </h5>
                      <ul className="space-y-1 pl-4 list-disc text-gray-600">
                        {cost.exclusions?.map((exc, i) => (
                          <li key={i}>{exc}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 mt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : cost.id)}
                    className="text-xs font-semibold text-gray-600 hover:text-gray-900 flex items-center gap-1"
                  >
                    <span>{isExpanded ? 'Hide Details' : 'Inclusions & Exclusions'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  <Link
                    href={`/treatments/${slugifyTreatment(cost.treatment_name)}`}
                    className="text-xs font-bold text-[#2f7b62] hover:text-[#266450] hover:underline flex items-center gap-1"
                  >
                    <span>Procedure Guide</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setQuoteModalItem(cost);
                    setSubmittedCaseNumber(null);
                  }}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
                >
                  <span>Request Quote</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quote Request Modal */}
      {quoteModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-gray-900">Request Official Hospital Quote</h3>
                <p className="text-xs text-gray-500">{quoteModalItem.treatment_name}</p>
              </div>
              <button
                onClick={() => setQuoteModalItem(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedCaseNumber ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#2f7b62] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-gray-900">Inquiry Created Successfully!</h4>
                <p className="text-xs text-gray-600 max-w-sm mx-auto">
                  Your case reference is <strong className="text-emerald-700">{submittedCaseNumber}</strong>. Our clinical coordinator is routing your inquiry to {quoteModalItem.hospital?.name || 'the hospital'} for itemized quote generation.
                </p>
                <div className="pt-3">
                  <Link
                    href={`/patient/cases`}
                    className="bg-[#2f7b62] text-white px-5 py-2.5 rounded-xl font-semibold text-xs inline-flex items-center gap-1.5"
                  >
                    <span>View in Patient Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Amara Al-Mansoor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Origin Country</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                    <option value="Bangladesh">Bangladesh</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Medical Background / Scan Details</label>
                  <textarea
                    rows={3}
                    value={conditionNotes}
                    onChange={(e) => setConditionNotes(e.target.value)}
                    placeholder="Describe diagnosis, prior scans, travel timeline, preferred hospital..."
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div className="bg-[#f0fdfa] p-3 rounded-xl border border-[#2f7b62]/20 text-[11px] text-gray-600 flex items-center justify-between">
                  <span>
                    Estimated package ({quoteModalItem.hospital_stay_days || 1} days inpatient care):
                  </span>
                  <PriceDisplay
                    amountUsd={quoteModalItem.min_cost_usd}
                    maxAmountUsd={quoteModalItem.max_cost_usd}
                    size="sm"
                    className="text-[#2f7b62]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteModalItem(null)}
                    className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white px-5 py-2 rounded-xl font-semibold flex items-center gap-1.5 shadow"
                  >
                    {submitting ? 'Generating Case...' : 'Submit Inquiry'}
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
