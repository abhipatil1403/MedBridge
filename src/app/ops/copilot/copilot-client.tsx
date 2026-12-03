'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PriceDisplay } from '@/components/price-display';
import {
  PhoneCall,
  Sparkles,
  RefreshCw,
  Building2,
  UserSquare2,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  MapPin,
  Send,
  HelpCircle,
} from 'lucide-react';

const SAMPLE_NOTES = [
  {
    label: 'Cardiac CABG Call (Oman)',
    text: 'Caller Tariq Al-Balushi calling on behalf of his 59yo father in Muscat. Father diagnosed with severe 3-vessel coronary artery disease. Angiography done last week. Looking for bypass surgery in Delhi or Gurgaon. Speaks Arabic and basic English. Budget around $6,000 to $8,000 USD. Wants surgery within 2 weeks if medical visa can be expedited.',
  },
  {
    label: 'Robotic Knee Call (Dubai)',
    text: 'Patient Fatima Zahra, 64yo female from Dubai. Severe grade 4 bilateral knee osteoarthritis, difficulty walking 50 meters. Prior steroid injections failed. Wants robotic total knee replacement in Delhi. Companion daughter traveling with her. Budget approx $9,000 USD. Prefers female coordinator if possible.',
  },
  {
    label: 'Liver Transplant Call (Kenya)',
    text: 'Inquiry from Nairobi, Kenya. Patient Samuel Ochieng, 42yo male with end-stage liver disease secondary to NASH. Brother is willing living donor with matched blood group (O+). Needs comprehensive donor-recipient workup and legal authorization committee assistance in India. Budget $32,000 USD. Arriving next month.',
  },
];

export function OpsCopilotClient() {
  const [rawNotes, setRawNotes] = useState(SAMPLE_NOTES[0].text);
  const [loading, setLoading] = useState(false);
  const [brief, setBrief] = useState<any>(null);
  const [creatingCase, setCreatingCase] = useState(false);
  const [createdCase, setCreatedCase] = useState<any>(null);

  const handleSynthesize = async () => {
    if (!rawNotes.trim() || loading) return;

    setLoading(true);
    setCreatedCase(null);
    try {
      const res = await fetch('/api/ai/ops-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawNotes, createCase: false }),
      });
      const data = await res.json();
      if (data.brief) {
        setBrief(data.brief);
      }
    } catch (e: any) {
      alert('Error running copilot: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCase = async () => {
    if (!brief || creatingCase) return;

    setCreatingCase(true);
    try {
      const res = await fetch('/api/ai/ops-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawNotes, createCase: true }),
      });
      const data = await res.json();
      if (data.brief?.created_case) {
        setCreatedCase(data.brief.created_case);
      }
    } catch (e: any) {
      alert('Error creating case: ' + e.message);
    } finally {
      setCreatingCase(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Call Notes Input */}
      <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-[#2f7b62] flex items-center justify-center font-bold">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">Coordinator Call Notes</h3>
              <p className="text-[11px] text-gray-400">Live call transcription or email paste</p>
            </div>
          </div>

          <span className="text-[10px] text-gray-400 font-mono">Agent 2 (20B Fast)</span>
        </div>

        {/* Sample Call Notes Buttons */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Load Sample Call Notes:
          </label>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_NOTES.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setRawNotes(sample.text)}
                className="text-[11px] bg-gray-100 hover:bg-[#f0fdfa] hover:text-[#2f7b62] text-gray-700 px-2.5 py-1 rounded-lg transition border border-gray-200/80 font-medium"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">Raw Notes Text</label>
          <textarea
            rows={10}
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            placeholder="Type notes as the patient speaks on phone: symptoms, country, budget, travel timeline..."
            className="w-full bg-[#f8faf9] border border-gray-300 rounded-2xl p-4 text-xs text-gray-900 leading-relaxed focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleSynthesize}
          disabled={loading || !rawNotes.trim()}
          className="w-full bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Synthesizing in &lt; 2s...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Synthesize Call Notes (<span className="text-emerald-200">Sub-2s</span>)</span>
            </>
          )}
        </button>
      </div>

      {/* Right Column: Structured AI Brief & One-Click Creation */}
      <div className="lg:col-span-7 space-y-4">
        {brief ? (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-100 text-[#2f7b62] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    Structured Clinical Brief
                  </span>
                  <span className="text-[11px] text-gray-400 flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3 text-[#2f7b62]" />
                    <span>{brief.processing_time_ms}ms latency</span>
                  </span>
                </div>
                <h3 className="text-xl font-black text-gray-900 mt-1">
                  {brief.patient_name || 'International Patient'} ({brief.country || 'International'})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                  brief.urgency_level === 'urgent' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {brief.urgency_level || 'Routine'} Urgency
                </span>
              </div>
            </div>

            {/* Condition & Specialty */}
            <div className="space-y-3">
              <div>
                <span className="text-xs text-gray-400 block mb-0.5">Clinical Condition Summary:</span>
                <p className="text-xs sm:text-sm font-medium text-gray-800 bg-[#f8faf9] p-3.5 rounded-xl border border-gray-100 leading-relaxed">
                  {brief.condition_summary}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block mb-0.5">Target Specialty</span>
                  <span className="font-bold text-gray-900">{brief.target_specialty}</span>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block mb-0.5">Preferred Hub</span>
                  <span className="font-bold text-gray-900">{brief.preferred_city || 'Delhi NCR'}</span>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block mb-0.5">Estimated Budget</span>
                  <PriceDisplay
                    amount={brief.budget_min_usd || 4000}
                    maxAmount={brief.budget_max_usd || 8000}
                    className="font-bold text-[#2f7b62]"
                  />
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="text-gray-400 block mb-0.5">Language</span>
                  <span className="font-bold text-gray-900">{brief.language || 'English'}</span>
                </div>
              </div>
            </div>

            {/* Grounded Matching Providers */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Live Grounded Matches from Database
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Hospitals */}
                <div className="bg-[#f0fdfa] p-3.5 rounded-2xl border border-[#2f7b62]/20 space-y-2">
                  <div className="font-bold text-gray-900 flex items-center gap-1.5 text-xs">
                    <Building2 className="w-4 h-4 text-[#2f7b62]" />
                    <span>Top Recommended Hospitals:</span>
                  </div>
                  <ul className="space-y-1 text-gray-700 text-[11px]">
                    {brief.matched_hospitals?.map((h: any) => (
                      <li key={h.id} className="line-clamp-1">
                        • <strong>{h.name}</strong> ({h.city})
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Doctors */}
                <div className="bg-blue-50/50 p-3.5 rounded-2xl border border-blue-200 space-y-2">
                  <div className="font-bold text-gray-900 flex items-center gap-1.5 text-xs">
                    <UserSquare2 className="w-4 h-4 text-blue-600" />
                    <span>Top Matching Specialists:</span>
                  </div>
                  <ul className="space-y-1 text-gray-700 text-[11px]">
                    {brief.matched_doctors?.map((d: any) => (
                      <li key={d.id} className="line-clamp-1 flex items-center gap-1">
                        • <strong>{d.full_name}</strong>
                        <span className="text-gray-400">·</span>
                        <PriceDisplay amount={d.teleconsult_fee_usd || 35} className="font-semibold text-blue-700" />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Next Action & Case Creation */}
            <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-gray-500">
                Recommended Action: <strong className="text-gray-800">{brief.suggested_action || 'Request MRI scans and generate official hospital quote.'}</strong>
              </div>

              {createdCase ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Created: {createdCase.case_number}</span>
                  </span>
                  <Link
                    href={`/ops/cases`}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow"
                  >
                    Open in Pipeline
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateCase}
                  disabled={creatingCase}
                  className="bg-[#0f1b2d] hover:bg-gray-800 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow"
                >
                  {creatingCase ? 'Creating Case...' : 'Create Case in Pipeline Board'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white p-12 text-center rounded-3xl border border-gray-200 text-gray-400 space-y-3 h-[460px] flex flex-col items-center justify-center">
            <Sparkles className="w-12 h-12 text-gray-300" />
            <h4 className="font-bold text-base text-gray-800">Phone Copilot Ready</h4>
            <p className="text-xs text-gray-500 max-w-sm">
              Click &quot;Synthesize Call Notes&quot; on the left to extract structured clinical briefs and grounded hospital matches in under 2 seconds.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
