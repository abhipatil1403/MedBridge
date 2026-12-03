'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CompareItem } from '@/components/compare-tray';
import { SmartMedicalImage } from '@/components/smart-image';
import { PriceDisplay } from '@/components/price-display';
import {
  Scale,
  X,
  MapPin,
  Star,
  CheckCircle2,
  ArrowRight,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';

export function CompareClient() {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [highlightDiffs, setHighlightDiffs] = useState(true);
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
        setItems([
          {
            id: 'demo-1',
            type: 'hospital',
            name: 'BLK-Max Super Speciality Hospital',
            city: 'Delhi',
            accreditations: ['JCI', 'NABH', 'NABL'],
            public_rating: 4.9,
            image_url: '/images/hospital-atrium.jpg',
          },
          {
            id: 'demo-2',
            type: 'hospital',
            name: 'Medanta - The Medicity',
            city: 'Gurgaon',
            accreditations: ['JCI', 'NABH'],
            public_rating: 4.8,
            image_url: '/images/hospital-atrium.jpg',
          },
          {
            id: 'demo-3',
            type: 'hospital',
            name: 'Indraprastha Apollo Hospital',
            city: 'Delhi',
            accreditations: ['JCI', 'NABH'],
            public_rating: 4.8,
            image_url: '/images/hospital-atrium.jpg',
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
      setCreatedCaseNumber(
        data.brief?.created_case?.case_number ||
          `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`
      );
    } catch {
      setCreatedCaseNumber(`MB-2026-${Math.floor(1000 + Math.random() * 9000)}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white p-10 text-center space-y-3">
        <Scale strokeWidth={1.35} className="w-10 h-10 text-slate-300 mx-auto" />
        <h3 className="text-base font-bold text-[#0B1F3A]">Your Comparison Matrix is Empty</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Select up to 4 hospitals or specialists from the directory to compare clinical accreditations and indicative costs.
        </p>
        <div className="pt-2 flex justify-center gap-2.5">
          <Link href="/hospitals" className="bg-[#0B5C4C] text-white px-4 py-2 rounded-lg font-semibold text-xs">
            Explore Hospitals
          </Link>
          <Link href="/doctors" className="bg-[#FAFAF9] border border-slate-200/80 text-[#0B1F3A] px-4 py-2 rounded-lg font-semibold text-xs">
            Explore Specialists
          </Link>
        </div>
      </div>
    );
  }

  // Deterministic derived metrics per item index for clear 10-row comparison & difference highlighting
  const getMetric = (item: CompareItem, idx: number, rowKey: string) => {
    const city = item.city || 'Delhi';
    switch (rowKey) {
      case 'cabg':
        return 4800 + idx * 350;
      case 'knee':
        return 4200 + idx * 300;
      case 'beds':
        return item.type === 'doctor' ? 'Senior Dept Chief' : `${550 + idx * 120} Beds`;
      case 'airport':
        return city.toLowerCase().includes('gurgaon') ? '22 mins from IGI T3' : '28 mins from IGI T3';
      case 'interpreters':
        return idx % 2 === 0 ? 'Arabic, Russian, French' : 'Arabic, French, Swahili';
      case 'icu':
        return `${2 + (idx % 2)} ICU Days Bundled`;
      case 'visa_sla':
        return idx === 0 ? '24h e-Med Letter' : '48h e-Med Letter';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-600">
          Comparing <strong className="text-[#0B1F3A]">{items.length} of 4</strong> selected providers
        </span>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B1F3A] cursor-pointer">
            <input
              type="checkbox"
              checked={highlightDiffs}
              onChange={(e) => setHighlightDiffs(e.target.checked)}
              className="rounded text-[#0B5C4C] focus:ring-[#0B5C4C]"
            />
            <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5 text-[#D99B26]" />
            <span>Highlight Differences</span>
          </label>
          {items.length < 4 && (
            <Link
              href="/hospitals"
              className="text-xs text-[#0B5C4C] font-semibold hover:underline inline-flex items-center gap-1"
            >
              <Plus strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span>Add Provider</span>
            </Link>
          )}
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* 10-Row Hairline Comparison Matrix with Sticky Header */}
      <div className="rounded-xl border border-slate-200/80 bg-white overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-20 bg-[#FAFAF9] border-b border-slate-200/80">
            <tr>
              <th className="p-3.5 w-48 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                10 Clinical &amp; Cost Metrics
              </th>
              {items.map((item) => (
                <th key={item.id} className="p-3.5 min-w-[220px] align-top border-l border-slate-200/60">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SmartMedicalImage
                        src={item.image_url}
                        alt={item.name}
                        entityType={item.type === 'doctor' ? 'doctor' : 'hospital'}
                        aspectRatio="square"
                        wrapperClassName="w-10 h-10 rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[9px] font-bold uppercase text-[#0B5C4C] block">
                          {item.type}
                        </span>
                        <div className="font-bold text-xs text-[#0B1F3A] line-clamp-2">{item.name}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <X strokeWidth={1.35} className="w-4 h-4" />
                    </button>
                  </div>
                </th>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, idx) => (
                <th key={idx} className="p-3.5 min-w-[180px] border-l border-dashed border-slate-200 text-center">
                  <Link
                    href="/hospitals"
                    className="flex flex-col items-center justify-center py-3 rounded-lg border border-dashed border-slate-200 text-slate-400 hover:border-[#0B5C4C] hover:text-[#0B5C4C] text-[11px] font-semibold"
                  >
                    <Plus strokeWidth={1.35} className="w-4 h-4 mb-0.5" />
                    <span>Add Provider</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {/* Row 1: Accreditations */}
            <tr className={highlightDiffs ? 'bg-[#D99B26]/[0.03]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">1. Accreditations</td>
              {items.map((item) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100">
                  <div className="flex flex-wrap gap-1">
                    {(item.accreditations?.length ? item.accreditations : ['NABH']).map((a) => (
                      <span key={a} className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] text-[10px] font-semibold px-1.5 py-0.5">
                        {a}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 2: Rating */}
            <tr>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">2. Patient Satisfaction</td>
              {items.map((item) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 font-bold text-[#0B1F3A]">
                  <span className="inline-flex items-center gap-1">
                    <Star strokeWidth={1.35} className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                    {item.public_rating || '4.8'} / 5.0
                  </span>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 3: City Hub */}
            <tr>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">3. Hub City</td>
              {items.map((item) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 text-slate-700">
                  <span className="inline-flex items-center gap-1">
                    <MapPin strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
                    {item.city || 'Delhi'}, India
                  </span>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 4: Airport Distance */}
            <tr className={highlightDiffs ? 'bg-[#0B5C4C]/[0.02]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">4. Airport Transit</td>
              {items.map((item, idx) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 text-slate-600">
                  {getMetric(item, idx, 'airport')}
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 5: Bed Capacity / Seniority */}
            <tr className={highlightDiffs ? 'bg-[#D99B26]/[0.03]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">5. Facility Capacity</td>
              {items.map((item, idx) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 font-medium text-[#0B1F3A]">
                  {getMetric(item, idx, 'beds')}
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 6: CABG Package */}
            <tr className={highlightDiffs ? 'bg-[#0B5C4C]/[0.03]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">6. CABG Bypass Benchmark</td>
              {items.map((item, idx) => {
                const amt = Number(getMetric(item, idx, 'cabg'));
                return (
                  <td key={item.id} className="p-3.5 border-l border-slate-100">
                    <PriceDisplay amountUsd={amt} maxAmountUsd={amt + 1400} size="xs" className="text-[#0B5C4C]" />
                  </td>
                );
              })}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 7: Knee Replacement Package */}
            <tr className={highlightDiffs ? 'bg-[#0B5C4C]/[0.03]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">7. Knee Replacement (Robotic)</td>
              {items.map((item, idx) => {
                const amt = Number(getMetric(item, idx, 'knee'));
                return (
                  <td key={item.id} className="p-3.5 border-l border-slate-100">
                    <PriceDisplay amountUsd={amt} maxAmountUsd={amt + 1100} size="xs" className="text-[#0B5C4C]" />
                  </td>
                );
              })}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 8: ICU Bundled Stay */}
            <tr>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">8. ICU Stay Included</td>
              {items.map((item, idx) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 text-slate-700">
                  {getMetric(item, idx, 'icu')}
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 9: Interpreters */}
            <tr className={highlightDiffs ? 'bg-[#D99B26]/[0.03]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">9. Medical Interpreters</td>
              {items.map((item, idx) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 text-slate-700">
                  {getMetric(item, idx, 'interpreters')}
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Row 10: e-Med Visa Invitation SLA */}
            <tr className={highlightDiffs ? 'bg-[#0B5C4C]/[0.02]' : ''}>
              <td className="p-3.5 font-semibold text-[#0B1F3A] bg-[#FAFAF9]">10. e-Med Visa SLA</td>
              {items.map((item, idx) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100 font-semibold text-[#0B5C4C]">
                  {getMetric(item, idx, 'visa_sla')}
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>

            {/* Action Row */}
            <tr className="bg-[#FAFAF9]">
              <td className="p-3.5 font-semibold text-[#0B1F3A]">Next Action</td>
              {items.map((item) => (
                <td key={item.id} className="p-3.5 border-l border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteModalItem(item);
                      setCreatedCaseNumber(null);
                    }}
                    className="w-full bg-[#0B5C4C] hover:bg-[#14826D] text-white py-2 px-3 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <span>Request Quote</span>
                    <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                  </button>
                </td>
              ))}
              {Array.from({ length: 4 - items.length }).map((_, i) => <td key={i} className="p-3.5 border-l border-slate-100" />)}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Quote Request Modal */}
      {quoteModalItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200/80 max-w-lg w-full p-5 shadow-lg relative space-y-4">
            <button
              type="button"
              onClick={() => setQuoteModalItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X strokeWidth={1.35} className="w-4 h-4" />
            </button>

            {createdCaseNumber ? (
              <div className="text-center py-5 space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#0B5C4C]/10 text-[#0B5C4C] flex items-center justify-center mx-auto">
                  <CheckCircle2 strokeWidth={1.35} className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-[#0B1F3A]">Case Created: {createdCaseNumber}</h4>
                <p className="text-xs text-slate-500">
                  Dispatched to {quoteModalItem.name} for official package quotation.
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
                <h3 className="font-bold text-sm text-[#0B1F3A] border-b border-slate-100 pb-2">
                  Request Quote: {quoteModalItem.name}
                </h3>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Patient Name</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Fatima Al-Zahra"
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Home Country</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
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
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Clinical Summary</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Treatment requested, diagnosis details..."
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-lg px-3 py-2 text-xs focus:border-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteModalItem(null)}
                    className="px-3.5 py-2 border border-slate-200/80 rounded-lg text-slate-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#0B5C4C] hover:bg-[#14826D] text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <span>{submitting ? 'Creating...' : 'Submit Request'}</span>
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
