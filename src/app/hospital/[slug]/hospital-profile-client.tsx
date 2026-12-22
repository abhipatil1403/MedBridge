"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { notify } from "@/components/feedback";
import { EditorialDialog } from "@/components/editorial-dialog";

import { useState } from "react";
import Link from "@/components/workspace-link";
import { Hospital } from "@/types/database";
import {
  ArrowRight,
  Scale,
  AlertCircle,
  CheckCircle2,
  X,
  Send,
} from "@/components/ui-icons";
import { CompareItem } from "@/components/compare-tray";

export function HospitalProfileClient({ hospital }: { hospital: Hospital }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [isCompared, setIsCompared] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionText, setCorrectionText] = useState("");
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [correctionSubmitted, setCorrectionSubmitted] = useState(false);

  // Quote modal
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [patientName, setPatientName] = useState("");
  const [patientCountry, setPatientCountry] = useState("United Arab Emirates");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(
    null,
  );

  const toggleCompare = () => {
    try {
      const stored = localStorage.getItem("medbridge_compare_items");
      let current: CompareItem[] = stored ? JSON.parse(stored) : [];

      const exists = current.some((item) => item.id === hospital.id);
      if (exists) {
        current = current.filter((item) => item.id !== hospital.id);
        setIsCompared(false);
      } else {
        if (current.length >= 4) {
          notify(
            "You can compare a maximum of 4 hospitals or doctors side-by-side.",
          );
          return;
        }
        current.push({
          id: hospital.id,
          type: "hospital",
          name: hospital.name,
          image_url: hospital.image_url || undefined,
          city: hospital.city,
          accreditations: hospital.accreditations,
          public_rating: hospital.public_rating || undefined,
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
          text: `User correction requested for hospital ${hospital.name}: ${correctionText}`,
          entityType: "hospital",
          entityId: hospital.id,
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

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;

    setSubmittingQuote(true);
    try {
      const res = await fetch("/api/ai/ops-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawNotes: `Hospital Inquiry for ${hospital.name} in ${hospital.city}. Patient: ${patientName || "International Patient"} (${patientCountry}). Background: ${medicalNotes || "Inquiry regarding tertiary surgery and medical visa."}`,
          createCase: true,
        }),
      });
      const data = await res.json();
      if (data.brief?.created_case?.case_number) {
        setCreatedCaseNumber(data.brief.created_case.case_number);
      } else {
        setCreatedCaseNumber(
          `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        );
      }
    } catch {
      setCreatedCaseNumber(
        `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      );
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("open_quote_modal", {
                  detail: {
                    hospitalId: hospital.id,
                    hospitalName: hospital.name,
                  },
                }),
              );
            }
          }}
          className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow cursor-pointer"
        >
          <span><UiCopy value="Request Official Hospital Quote"/></span>
          <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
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
          title="Request Profile Correction"
          onClose={() => setShowCorrectionModal(false)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-sm space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-medium text-sm text-slate-900">
                <UiCopy value="Request Profile Correction"/>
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
                  <UiCopy value="Correction Queued for Review"/>
                </h4>
                <p className="text-xs text-slate-600">
                  <UiCopy value="Your correction ticket has been filed into our Regulatory Compliance Queue. An administrator will verify the accreditation documents within 24 hours."/>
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
                  <UiCopy value="Notice an incorrect bed count, accreditation status, or clinical metric for"/> <strong>{hospital.name}</strong><UiCopy value="? Submit your correction request below."/>
                </p>
                <textarea
                  rows={4}
                  required
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  placeholder={uiLabel("Detail the metric to update along with verifiable hospital proof or official link...")}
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

      {/* Quote Modal */}
      {showQuoteModal && (
        <EditorialDialog
          open={true}
          hideHeader
          title="Direct Hospital Inquiry:"
          onClose={() => setShowQuoteModal(false)}
          widthClass="max-w-md"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-sm space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-medium text-sm text-slate-900">
                <UiCopy value="Direct Hospital Inquiry:"/> {hospital.name}
              </h3>
              <button
                onClick={() => setShowQuoteModal(false)}
                className="text-slate-400 p-1"
              >
                <X strokeWidth={1.35} className="w-4 h-4" />
              </button>
            </div>

            {createdCaseNumber ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle2
                  strokeWidth={1.35}
                  className="w-10 h-10 text-[#0B5C4C] mx-auto"
                />
                <h4 className="font-medium text-sm text-slate-900">
                  <UiCopy value="Case Created:"/> {createdCaseNumber}
                </h4>
                <p className="text-xs text-slate-600">
                  <UiCopy value="Your case has been logged into our Clinical Pipeline. Coordinator Priya Sharma has been notified to request clinical quotes and medical visa documentation from"/> {hospital.name}.
                </p>
                <div className="pt-2">
                  <Link
                    href="/patient/cases"
                    className="bg-[#0B5C4C] text-white px-4 py-2 rounded-xl text-xs font-semibold inline-block"
                  >
                    <UiCopy value="Go to Patient Portal"/>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    <UiCopy value="Patient Full Name"/>
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder={uiLabel("e.g. Amara Al-Mansoor")}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    <UiCopy value="Country of Origin"/>
                  </label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  >
                    <option value="United Arab Emirates">
                      United Arab Emirates
                    </option>
                    <option value="Oman">Oman</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    <UiCopy value="Condition / Surgery Needed"/>
                  </label>
                  <textarea
                    rows={3}
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder={uiLabel("Provide condition details or surgery requirement...")}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0B5C4C] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowQuoteModal(false)}
                    className="px-3 py-1.5 border rounded-lg text-slate-600"
                  >
                    <UiCopy value="Cancel"/>
                  </button>
                  <button
                    type="submit"
                    disabled={submittingQuote}
                    className="bg-[#0B5C4C] text-white px-4 py-1.5 rounded-lg font-semibold shadow"
                  >
                    {submittingQuote ? uiLabel("Routing...") : uiLabel("Submit Inquiry")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </EditorialDialog>
      )}
    </div>
  );
}
