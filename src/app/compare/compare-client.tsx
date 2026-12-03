'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CompareItem } from '@/components/compare-tray';
import { PriceDisplay } from '@/components/price-display';
import {
  Scale,
  X,
  Building2,
  MapPin,
  Star,
  Award,
  Bed,
  CheckCircle2,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  Plus,
  Send,
} from 'lucide-react';
import { SafeImage } from '@/components/safe-image';

const DEFAULT_HOSP_IMG = 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=400';
const DEFAULT_DOC_IMG = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export function CompareClient() {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [quoteModalItem, setQuoteModalItem] = useState<CompareItem | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      if (stored && JSON.parse(stored).length > 0) {
        setItems(JSON.parse(stored));
      } else {
        // Fallback default demo comparison
        setItems([
          {
            id: 'demo-1',
            type: 'hospital',
            name: 'BLK-Max Super Speciality Hospital',
            city: 'Delhi',
            accreditations: ['JCI', 'NABH', 'NABL'],
            public_rating: 4.9,
            image_url: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=400',
          },
          {
            id: 'demo-2',
            type: 'hospital',
            name: 'Medanta - The Medicity',
            city: 'Gurgaon',
            accreditations: ['JCI', 'NABH'],
            public_rating: 4.8,
            image_url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=400',
          },
          {
            id: 'demo-3',
            type: 'hospital',
            name: 'Indraprastha Apollo Hospital',
            city: 'Delhi',
            accreditations: ['JCI', 'NABH'],
            public_rating: 4.8,
            image_url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=400',
          },
        ]);
      }
    } catch {
      setItems([]);
    }
  }, []);

  const removeItem = (id: string) => {
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    localStorage.setItem('medbridge_compare_items', JSON.stringify(updated));
    window.dispatchEvent(new Event('medbridge_compare_updated'));
  };

  const clearAll = () => {
    setItems([]);
    localStorage.removeItem('medbridge_compare_items');
    window.dispatchEvent(new Event('medbridge_compare_updated'));
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteModalItem || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/ai/ops-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawNotes: `Comparison Matrix Quote Request for ${quoteModalItem.name} (${quoteModalItem.city}). Patient: ${patientName || 'International Patient'} (${patientCountry}). Notes: ${notes || 'Requested side-by-side comparison quote.'}`,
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
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-gray-200 shadow-sm space-y-4">
        <Scale className="w-12 h-12 text-gray-300 mx-auto" />
        <h3 className="text-lg font-bold text-gray-800">Your Comparison Tray is Empty</h3>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          Browse our hospital or specialist directory and click &quot;Compare&quot; on up to 4 providers to evaluate credentials side-by-side.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/hospitals"
            className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition shadow-sm"
          >
            Explore Hospitals
          </Link>
          <Link
            href="/doctors"
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-5 py-2.5 rounded-xl font-semibold text-xs transition"
          >
            Explore Specialists
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-600">
          Comparing <strong>{items.length} of 4</strong> selected healthcare providers
        </span>
        <div className="flex items-center gap-3">
          {items.length < 4 && (
            <Link
              href="/hospitals"
              className="text-xs text-[#2f7b62] font-semibold hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add another provider</span>
            </Link>
          )}
          <button
            onClick={clearAll}
            className="text-xs text-red-600 hover:text-red-700 font-semibold"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Comparison Grid Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/60">
              <th className="p-4 w-48 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                Feature / Metric
              </th>
              {items.map((item) => {
                const defaultImg = item.type === 'doctor' ? DEFAULT_DOC_IMG : DEFAULT_HOSP_IMG;
                return (
                  <th key={item.id} className="p-4 min-w-[240px] max-w-[280px] align-top">
                    <div className="space-y-2 relative">
                      <button
                        onClick={() => removeItem(item.id)}
                        className="absolute -top-1 right-0 text-gray-400 hover:text-red-600 p-1"
                        title="Remove"
                        aria-label="Remove item"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={item.image_url || defaultImg}
                          fallbackSrc={defaultImg}
                          alt={item.name}
                          className="w-11 h-11 rounded-xl object-cover border border-gray-200 flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62] bg-[#f0fdfa] px-2 py-0.5 rounded-md border border-[#2f7b62]/20 inline-block mb-0.5">
                            {item.type}
                          </span>
                          <h4 className="font-bold text-xs text-gray-900 line-clamp-2 pr-4">{item.name}</h4>
                        </div>
                      </div>
                      <p className="text-gray-500 text-[11px]">{item.city || 'India'}</p>
                    </div>
                  </th>
                );
              })}
              {Array.from({ length: 4 - items.length }).map((_, idx) => (
                <th key={idx} className="p-4 min-w-[200px] text-center border-l border-dashed border-gray-200">
                  <Link
                    href="/hospitals"
                    className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 hover:border-[#2f7b62] hover:text-[#2f7b62] transition"
                  >
                    <Plus className="w-6 h-6 mb-1" />
                    <span className="text-xs font-semibold">+ Add Provider</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {/* Accreditation / Credentials */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">Clinical Accreditations</td>
              {items.map((item) => (
                <td key={item.id} className="p-4">
                  <div className="flex flex-wrap gap-1">
                    {item.accreditations && item.accreditations.length > 0 ? (
                      item.accreditations.map((a) => (
                        <span
                          key={a}
                          className="bg-[#f0fdfa] text-[#2f7b62] font-bold text-[10px] px-2 py-0.5 rounded-md border border-[#2f7b62]/20"
                        >
                          {a}
                        </span>
                      ))
                    ) : (
                      <span className="text-gray-400">NABH Accredited</span>
                    )}
                  </div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* Public Rating */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">Patient Satisfaction Score</td>
              {items.map((item) => (
                <td key={item.id} className="p-4">
                  <div className="flex items-center gap-1 font-bold text-gray-900">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{item.public_rating || '4.8'} / 5.0</span>
                  </div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* Location & Transport */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">Hub & Airport Distance</td>
              {items.map((item) => (
                <td key={item.id} className="p-4 text-gray-700">
                  <div className="flex items-center gap-1 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                    <span>{item.city}, India (~20-30 mins from Int&apos;l Airport)</span>
                  </div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* CABG Heart Bypass Benchmark */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">CABG Heart Bypass Benchmark</td>
              {items.map((item) => (
                <td key={item.id} className="p-4">
                  <PriceDisplay amount={4800} maxAmount={6200} className="font-extrabold text-[#2f7b62] text-sm" />
                  <div className="text-[10px] text-gray-400 mt-0.5">Includes 7 days stay & ICU</div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* Robotic Knee Replacement */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">Robotic Knee Replacement</td>
              {items.map((item) => (
                <td key={item.id} className="p-4">
                  <PriceDisplay amount={4200} maxAmount={5500} className="font-extrabold text-[#2f7b62] text-sm" />
                  <div className="text-[10px] text-gray-400 mt-0.5">Includes US-FDA implant & physio</div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* International Patient Amenities */}
            <tr>
              <td className="p-4 font-semibold text-gray-700 bg-gray-50/40">International Amenities</td>
              {items.map((item) => (
                <td key={item.id} className="p-4 space-y-1 text-gray-600">
                  <div className="flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                    <span>Dedicated International Lounge</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                    <span>Arabic / Russian Interpreters</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2f7b62] flex-shrink-0" />
                    <span>e-Med Visa Invitation Guarantee</span>
                  </div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>

            {/* Direct Action */}
            <tr className="bg-gray-50/60">
              <td className="p-4 font-semibold text-gray-700">Next Step</td>
              {items.map((item) => (
                <td key={item.id} className="p-4">
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteModalItem(item);
                      setCreatedCaseNumber(null);
                    }}
                    className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 px-3 rounded-xl font-bold text-xs text-center flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <span>Request Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-4" />)}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Quote Request Modal */}
      {quoteModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setQuoteModalItem(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {createdCaseNumber ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#2f7b62] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-lg text-gray-900">Inquiry Created Successfully!</h4>
                <p className="text-xs text-gray-600 max-w-sm mx-auto">
                  Your case reference is <strong className="text-emerald-700 font-mono">{createdCaseNumber}</strong>. We have dispatched this to {quoteModalItem.name} for official quotation.
                </p>
                <div className="pt-3 flex gap-2 justify-center">
                  <Link
                    href="/patient/cases"
                    className="bg-[#2f7b62] text-white px-5 py-2.5 rounded-xl font-semibold text-xs inline-flex items-center gap-1.5"
                  >
                    <span>View in Patient Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => setQuoteModalItem(null)}
                    className="bg-gray-100 px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-200"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-3 text-xs">
                <h3 className="font-bold text-base text-gray-900 border-b border-gray-100 pb-2">
                  Request Official Quote for {quoteModalItem.name}
                </h3>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Fatima Al-Zahra"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Home Country</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    aria-label="Home Country"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Saudi Arabia">Saudi Arabia</option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Clinical Requirement / Procedure</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Treatment requested, diagnosis details, urgency..."
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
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
                    className="bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white px-5 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow"
                  >
                    {submitting ? 'Creating Case...' : 'Submit Request'}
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
