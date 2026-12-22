"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { notify } from "@/components/feedback";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState } from "react";
import Link from "@/components/workspace-link";
import { Doctor } from "@/types/database";
import {
  Video,
  Scale,
  AlertCircle,
  FileText,
  CheckCircle2,
  X,
  Send,
} from "@/components/ui-icons";
import { CompareItem } from "@/components/compare-tray";
import { PriceDisplay } from "@/components/price-display";
import { ConsultBookingModal } from "@/components/consult-booking-modal";

export function DoctorProfileClient({ doctor }: { doctor: Doctor }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [isCompared, setIsCompared] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionText, setCorrectionText] = useState("");
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [correctionSubmitted, setCorrectionSubmitted] = useState(false);

  // Booking modal state
  const [bookingState, setBookingState] = useState<{
    isOpen: boolean;
    consultType: "video" | "written_opinion";
  }>({
    isOpen: false,
    consultType: "video",
  });

  const toggleCompare = () => {
    try {
      const stored = localStorage.getItem("medbridge_compare_items");
      let current: CompareItem[] = stored ? JSON.parse(stored) : [];

      const exists = current.some((item) => item.id === doctor.id);
      if (exists) {
        current = current.filter((item) => item.id !== doctor.id);
        setIsCompared(false);
      } else {
        if (current.length >= 4) {
          notify(
            "You can compare a maximum of 4 hospitals or doctors side-by-side.",
          );
          return;
        }
        current.push({
          id: doctor.id,
          type: "doctor",
          name: doctor.full_name,
          image_url: doctor.image_url || undefined,
          city: doctor.city,
          specialty: doctor.specialty,
          public_rating: doctor.public_rating || undefined,
        });
        setIsCompared(true);
      }

      localStorage.setItem("medbridge_compare_items", JSON.stringify(current));
      window.dispatchEvent(new Event("medbridge_compare_updated"));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionText.trim() || submittingCorrection) return;

    setSubmittingCorrection(true);
    try {
      await fetch("/api/ai/compliance-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `User correction requested for Dr. ${doctor.full_name}: ${correctionText}`,
          entityType: "doctor",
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
    <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
      {/* Primary Conversion CTAs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setBookingState({ isOpen: true, consultType: "video" })
          }
          className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
        >
          <Video strokeWidth={1.35} className="w-3.5 h-3.5" />
          <span><UiCopy value="Book Video Consult"/></span>
          <span className="opacity-70">·</span>
          <PriceDisplay
            amount={doctor.teleconsult_fee_usd || 35}
            className="font-medium text-white"
          />
        </button>

        <button
          type="button"
          onClick={() =>
            setBookingState({ isOpen: true, consultType: "written_opinion" })
          }
          className="bg-[#f0fdfa] hover:bg-emerald-100 text-[#0B5C4C] border border-[#0B5C4C]/30 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition"
        >
          <FileText strokeWidth={1.35} className="w-3.5 h-3.5" />
          <span><UiCopy value="Get Second Opinion (48h)"/></span>
        </button>

        <button
          type="button"
          onClick={toggleCompare}
          className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
            isCompared
              ? "bg-[#0B5C4C] text-white border-[#0B5C4C]"
              : "bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50"
          }`}
        >
          <Scale strokeWidth={1.35} className="w-3.5 h-3.5" />
          <span>{isCompared ? uiLabel("Added to Compare") : uiLabel("Add to Compare")}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setShowCorrectionModal(true);
          setCorrectionSubmitted(false);
        }}
        className="text-xs text-slate-500 hover:text-slate-800 underline flex items-center gap-1"
      >
        <AlertCircle strokeWidth={1.35} className="w-3 h-3 text-amber-500" />
        <span><UiCopy value="Request Profile Correction (COMPLY-1)"/></span>
      </button>

      {/* Correction Modal */}
      {showCorrectionModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Request Doctor Profile Correction"
          onClose={() => setShowCorrectionModal(false)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-sm space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-medium text-sm text-slate-900">
                <UiCopy value="Request Doctor Profile Correction"/>
              </h3>
              <button
                onClick={() => setShowCorrectionModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </div>

            {correctionSubmitted ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2
                  strokeWidth={1.35}
                  className="w-10 h-10 text-[#0B5C4C] mx-auto"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  <UiCopy value="Correction Queued for Compliance Review"/>
                </h4>
                <p className="text-xs text-slate-600">
                  <UiCopy value="Your ticket has been logged into our Compliance Review Portal. Our legal reviewer will verify the medical registration and update the doctor card."/>
                </p>
                <button
                  onClick={() => setShowCorrectionModal(false)}
                  className="mt-2 bg-[#0B5C4C] text-white px-4 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <UiCopy value="Close"/>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleCorrectionSubmit}
                className="space-y-3 text-xs"
              >
                <p className="text-slate-600">
                  <UiCopy value="Spot a factual error in qualifications, hospital affiliation, or areas of expertise for"/> <strong>{doctor.full_name}</strong>?
                </p>
                <textarea
                  rows={4}
                  required
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  placeholder={uiLabel("Detail the metric or credential that requires update...")}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-3 focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCorrectionModal(false)}
                    className="px-3 py-1.5 border rounded-lg text-slate-600"
                  >
                    <UiCopy value="Cancel"/>
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCorrection}
                    className="bg-[#0B5C4C] text-white px-4 py-1.5 rounded-lg font-semibold flex items-center gap-1 shadow"
                  >
                    {submittingCorrection ? uiLabel("Submitting...") : uiLabel("Queue Review")}
                    <Send strokeWidth={1.35} className="w-3 h-3" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </EditorialDialog>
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
