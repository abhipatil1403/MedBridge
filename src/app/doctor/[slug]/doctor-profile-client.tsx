'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Doctor } from '@/types/database';
import { Video, Scale, AlertCircle, FileText, CheckCircle2, X, Send } from 'lucide-react';
import { CompareItem } from '@/components/compare-tray';
import { PriceDisplay } from '@/components/price-display';
import { ConsultBookingModal } from '@/components/consult-booking-modal';

export function DoctorProfileClient({ doctor }: { doctor: Doctor }) {
  const [isCompared, setIsCompared] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionText, setCorrectionText] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [correctionSubmitted, setCorrectionSubmitted] = useState(false);

  // Booking modal state
  const [bookingState, setBookingState] = useState<{
    isOpen: boolean;
    consultType: 'video' | 'written_opinion';
  }>({
    isOpen: false,
    consultType: 'video',
  });

  const toggleCompare = () => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      let current: CompareItem[] = stored ? JSON.parse(stored) : [];

      const exists = current.some((item) => item.id === doctor.id);
      if (exists) {
        current = current.filter((item) => item.id !== doctor.id);
        setIsCompared(false);
      } else {
        if (current.length >= 4) {
          alert('You can compare a maximum of 4 hospitals or doctors side-by-side.');
          return;
        }
        current.push({
          id: doctor.id,
          type: 'doctor',
          name: doctor.full_name,
          image_url: doctor.image_url || undefined,
          city: doctor.city,
          specialty: doctor.specialty,
          public_rating: doctor.public_rating || undefined,
        });
        setIsCompared(true);
      }

      localStorage.setItem('medbridge_compare_items', JSON.stringify(current));
      window.dispatchEvent(new Event('medbridge_compare_updated'));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionText.trim() || submittingCorrection) return;

    setSubmittingCorrection(true);
    try {
      await fetch('/api/ai/compliance-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `User correction requested for Dr. ${doctor.full_name}: ${correctionText}`,
          entityType: 'doctor',
          entityId: doctor.id,
          autoQueue: true,
        }),
      });
      setCorrectionSubmitted(true);
    } catch {
      setCorrectionSubmitted(true);
    } finally {
      setSubmittingCorrection(false);
    }
  };

  return (
    <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
      {/* Primary Conversion CTAs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setBookingState({ isOpen: true, consultType: 'video' })}
          className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
        >
          <Video className="w-3.5 h-3.5" />
          <span>Book Video Consult</span>
          <span className="opacity-70">·</span>
          <PriceDisplay amount={doctor.teleconsult_fee_usd || 35} className="font-bold text-white" />
        </button>

        <button
          type="button"
          onClick={() => setBookingState({ isOpen: true, consultType: 'written_opinion' })}
          className="bg-[#f0fdfa] hover:bg-emerald-100 text-[#2f7b62] border border-[#2f7b62]/30 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Get Second Opinion (48h)</span>
        </button>

        <button
          type="button"
          onClick={toggleCompare}
          className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
            isCompared
              ? 'bg-[#2f7b62] text-white border-[#2f7b62]'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>{isCompared ? 'Added to Compare' : 'Add to Compare'}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setShowCorrectionModal(true);
          setCorrectionSubmitted(false);
        }}
        className="text-[11px] text-gray-500 hover:text-gray-800 underline flex items-center gap-1"
      >
        <AlertCircle className="w-3 h-3 text-amber-500" />
        <span>Request Profile Correction (COMPLY-1)</span>
      </button>

      {/* Correction Modal */}
      {showCorrectionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm text-gray-900">Request Doctor Profile Correction</h3>
              <button onClick={() => setShowCorrectionModal(false)} className="text-gray-400 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            {correctionSubmitted ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#2f7b62] mx-auto" />
                <h4 className="font-bold text-sm text-gray-900">Correction Queued for Compliance Review</h4>
                <p className="text-xs text-gray-600">
                  Your ticket has been logged into our Compliance Review Portal. Our legal reviewer will verify the medical registration and update the doctor card.
                </p>
                <button
                  onClick={() => setShowCorrectionModal(false)}
                  className="mt-2 bg-[#2f7b62] text-white px-4 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleCorrectionSubmit} className="space-y-3 text-xs">
                <p className="text-gray-600">
                  Spot a factual error in qualifications, hospital affiliation, or areas of expertise for <strong>{doctor.full_name}</strong>?
                </p>
                <textarea
                  rows={4}
                  required
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  placeholder="Detail the metric or credential that requires update..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCorrectionModal(false)}
                    className="px-3 py-1.5 border rounded-lg text-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCorrection}
                    className="bg-[#2f7b62] text-white px-4 py-1.5 rounded-lg font-semibold flex items-center gap-1 shadow"
                  >
                    {submittingCorrection ? 'Submitting...' : 'Queue Review'}
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reusable Consultation & Second Opinion Modal */}
      <ConsultBookingModal
        isOpen={bookingState.isOpen}
        onClose={() => setBookingState((prev) => ({ ...prev, isOpen: false }))}
        consultType={bookingState.consultType}
        doctor={doctor}
      />
    </div>
  );
}
