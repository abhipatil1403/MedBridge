"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";

import React, { useState, useRef } from "react";
import Link from "@/components/workspace-link";
import { submitInquiry } from "@/lib/report-upload";
import {
  Building2,
  User,
  MessageSquare as Star,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  Plus as Sparkles,
  ShieldCheck,
  ArrowRight,
  Upload,
  X,
  PhoneCall,
  Video,
  Copy,
  Check,
} from "@/components/ui-icons";
import { ProviderRating } from "@/components/provider-rating";
import { TreatmentBenchmark } from "@/lib/treatment-benchmarks";
import { PriceDisplay } from "@/components/price-display";
import { SafeImage } from "@/components/safe-image";
import { QuoteModal } from "@/components/quote-modal";

export function TreatmentDetailClient({
  treatment,
  hospitals,
  doctors,
}: {
  treatment: TreatmentBenchmark;
  hospitals: any[];
  doctors: any[];
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  // Quote Form State inside sticky card
  const [patientName, setPatientName] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientCountry, setPatientCountry] = useState("United Arab Emirates");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdCaseNumber, setCreatedCaseNumber] = useState<string | null>(
    null,
  );
  const [formError, setFormError] = useState("");
  const [documentWarning, setDocumentWarning] = useState("");
  const [trackerUrl, setTrackerUrl] = useState("");
  const [copied, setCopied] = useState(false);

  // Modal State
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFile(e.target.files[0]);
    }
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setFormError("");
    try {
      const formData = new FormData();
      formData.append(
        "patientName",
        patientName.trim() || "International Patient",
      );
      formData.append(
        "patientEmail",
        patientEmail.trim() || "patient@example.com",
      );
      formData.append("patientPhone", patientPhone.trim());
      formData.append("patientCountry", patientCountry);
      formData.append("procedureName", treatment.name);
      formData.append("targetSpecialty", treatment.specialtyCategory);
      formData.append("notes", medicalNotes);
      if (attachedFile) {
        formData.append("file", attachedFile);
      }

      const data = await submitInquiry(formData);
      setCreatedCaseNumber(data.caseNumber);
      setTrackerUrl(data.trackerUrl);
      setDocumentWarning(data.documentWarning || "");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Your inquiry could not be created. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = () => {
    if (createdCaseNumber) {
      navigator.clipboard.writeText(createdCaseNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openQuoteWithHospital = (hosp: any) => {
    setSelectedHospital({ id: hosp.id, name: hosp.name });
    setSelectedDoctor(null);
    setQuoteModalOpen(true);
  };

  const openQuoteWithDoctor = (doc: any) => {
    setSelectedDoctor({ id: doc.id, name: doc.full_name });
    setSelectedHospital(
      doc.primary_hospital_id
        ? {
            id: doc.primary_hospital_id,
            name: doc.hospital_affiliation_name || "",
          }
        : null,
    );
    setQuoteModalOpen(true);
  };

  return (
    <>
      {documentWarning && (
        <FeedbackMessage role="alert">{documentWarning}</FeedbackMessage>
      )}
      {trackerUrl && (
        <Link href={trackerUrl} className="editorial-button mb-4">
          <UiCopy value="Open your case tracker"/>
        </Link>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Clinical Content (8 Cols) */}
        <div className="lg:col-span-8 space-y-8">
          {/* 1. Clinical Overview */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
              <Sparkles strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Surgical Procedure Overview"/></span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
              <UiCopy value="What Does"/> {treatment.shortName} <UiCopy value="Involve in India?"/>
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {treatment.procedureOverview}
            </p>

            <div className="pt-3 border-t border-slate-200/80">
              <h3 className="font-medium text-xs sm:text-sm text-slate-900 mb-2">
                <UiCopy value="Advanced Surgical Techniques Deployed"/>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {treatment.surgicalTechniques.map((tech, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 p-3 text-xs text-slate-700 font-medium border-t border-slate-200/80"
                  >
                    <CheckCircle2
                      strokeWidth={1.35}
                      className="w-4 h-4 text-[#0B5C4C] shrink-0 mt-0.5"
                    />
                    <span>{tech}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Pre-Op Diagnostic Workup Panel */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
              <FileText strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Diagnostic Requirements"/></span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
              Pre-Operative Tests & Scans Required
            </h2>
            <p className="text-xs text-slate-600">
              <UiCopy value="Patients may submit prior scans from their home country for initial medical board review. Upon arrival at the accredited hospital, standard validation repeats will be performed."/>
            </p>
            <div className="space-y-2">
              {treatment.diagnosticWorkup.map((diag, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 p-3 text-xs font-semibold text-slate-800 border-t border-slate-200/80"
                >
                  <span className="w-5 h-5 rounded-full bg-[#f0fdfa] text-[#0B5C4C] border border-[#0B5C4C]/30 flex items-center justify-center font-medium text-xs">
                    {idx + 1}
                  </span>
                  <span>{diag}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Package Inclusions vs Exclusions Breakdown */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
              <ShieldCheck strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Transparent Price Breakdown"/></span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
              <UiCopy value="What Is Included in the Surgical Package?"/>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* Inclusions */}
              <div className="p-4 sm:p-5 space-y-3 border-t border-slate-200/80">
                <div className="flex items-center gap-2 text-[#0B5C4C] font-medium text-xs sm:text-sm uppercase tracking-wide">
                  <CheckCircle2
                    strokeWidth={1.35}
                    className="w-4 h-4 text-[#0B5C4C]"
                  />
                  <span><UiCopy value="Standard Inclusions"/></span>
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {treatment.standardInclusions.map((inc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-medium">✓</span>
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Exclusions */}
              <div className="bg-rose-50/50 border border-rose-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-800 font-medium text-xs sm:text-sm uppercase tracking-wide">
                  <XCircle
                    strokeWidth={1.35}
                    className="w-4 h-4 text-rose-600"
                  />
                  <span><UiCopy value="Standard Exclusions"/></span>
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {treatment.standardExclusions.map((exc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-rose-500 font-medium">✕</span>
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 4. Day-by-Day Recovery Timeline */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
              <Clock strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Post-Op Milestones"/></span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
              Expected Hospital & Recovery Timeline in India
            </h2>

            <div className="space-y-3 pt-2">
              {treatment.recoveryTimeline.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3.5 border-t border-slate-200/80"
                >
                  <span className="bg-[#0B1F3A] text-emerald-400 font-medium text-xs px-3 py-1 rounded-full shrink-0 w-fit">
                    {item.day}
                  </span>
                  <p className="text-xs text-slate-700 font-medium leading-relaxed">
                    {item.milestone}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Top Accredited Hospitals for this Procedure */}
          {hospitals && hospitals.length > 0 && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
                    <UiCopy value="Accredited Centers"/>
                  </span>
                  <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
                    <UiCopy value="Top Hospitals for"/> {treatment.shortName}
                  </h2>
                </div>
                <Link
                  href="/hospitals"
                  className="text-xs font-medium text-[#0B5C4C] hover:underline hidden sm:inline"
                >
                  <UiCopy value="View All Hospitals"/> <ActionArrow />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {hospitals.slice(0, 4).map((hosp) => (
                  <div
                    key={hosp.id}
                    className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/50 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="bg-white text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-md border border-emerald-200">
                          {hosp.city}<UiCopy value=", India"/>
                        </span>
                        <div className="text-xs font-medium text-[#0B5C4C]">
                          <ProviderRating provider={hosp} />
                        </div>
                      </div>
                      <h4 className="font-medium text-sm text-slate-900 mt-2 line-clamp-1">
                        {hosp.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {hosp.accreditations?.join(" · ") ||
                          "JCI & NABH Accredited"}{" "}
                        · {hosp.bed_count || 650} <UiCopy value="Beds"/>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80">
                      <Link
                        href={`/hospital/${hosp.slug}`}
                        className="flex-1 text-center py-2 bg-white hover:bg-gray-100 text-slate-800 rounded-xl text-xs font-medium border border-slate-200/80 transition"
                      >
                        <UiCopy value="Hospital Profile"/>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openQuoteWithHospital(hosp)}
                        className="flex-1 py-2 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white rounded-xl text-xs font-medium transition shadow-xs"
                      >
                        <UiCopy value="Get Quote"/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. Top Specialists for this Procedure */}
          {doctors && doctors.length > 0 && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
                    <UiCopy value="Surgical Specialists"/>
                  </span>
                  <h2 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
                    <UiCopy value="Vetted Surgeons for"/> {treatment.shortName}
                  </h2>
                </div>
                <Link
                  href="/doctors"
                  className="text-xs font-medium text-[#0B5C4C] hover:underline hidden sm:inline"
                >
                  <UiCopy value="View All Specialists"/> <ActionArrow />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {doctors.slice(0, 4).map((doc) => (
                  <div
                    key={doc.id}
                    className="border border-slate-200/80 rounded-2xl p-4 bg-white flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <SafeImage
                        src={doc.image_url}
                        fallbackSrc="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300"
                        alt={doc.full_name}
                        className="w-14 h-14 rounded-xl object-cover border border-emerald-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs bg-[#f0fdfa] text-[#0B5C4C] font-medium px-1.5 py-0.2 rounded border border-[#0B5C4C]/20">
                          {doc.specialty}
                        </span>
                        <h4 className="font-medium text-xs sm:text-sm text-slate-900 line-clamp-1 mt-0.5">
                          {doc.full_name}
                        </h4>
                        <div className="text-xs text-slate-500 font-medium">
                          {doc.experience_years || 20}<UiCopy value="+ Yrs ·"/>{" "}
                          {doc.hospital_affiliation_name ||
                            "Accredited Hospital"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80">
                      <span className="text-slate-500"><UiCopy value="Video Consult:"/></span>
                      <PriceDisplay
                        amountUsd={doc.teleconsult_fee_usd || 35}
                        size="xs"
                        className="text-[#0B5C4C]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/doctor/${doc.slug}`}
                        className="flex-1 text-center py-1.5 bg-slate-50 hover:bg-gray-100 text-slate-800 rounded-xl text-xs font-medium border border-slate-200/80 transition"
                      >
                        <UiCopy value="Profile"/>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openQuoteWithDoctor(doc)}
                        className="flex-1 py-1.5 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white rounded-xl text-xs font-medium transition shadow-xs"
                      >
                        <UiCopy value="Book Consult"/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Sticky Quote Card (4 Cols) */}
        <div className="lg:col-span-4 sticky top-20 space-y-4">
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="space-y-1">
              <span className="bg-emerald-50 text-[#0B5C4C] text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-200">
                <UiCopy value="Direct Hospital Board Review"/>
              </span>
              <h3 className="font-medium text-lg text-[#0B1F3A] leading-snug">
                <UiCopy value="Get Itemized Hospital quotes"/>
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                <UiCopy value="Receive non-binding treatment estimates from top JCI Indian hospitals within 24 to 48 hours."/>
              </p>
            </div>

            {!createdCaseNumber ? (
              <form onSubmit={handleCardSubmit} className="space-y-3 text-xs">
                {formError && (
                  <FeedbackMessage role="alert">{formError}</FeedbackMessage>
                )}

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="Your Full Name *"/>
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder={uiLabel("e.g., Amara Al-Mansoor")}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="Email (for Quotes) *"/>
                  </label>
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder={uiLabel("e.g., amara@example.com")}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="WhatsApp / Phone *"/>
                  </label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="e.g., +971 50 123 4567"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="Country *"/>
                  </label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  >
                    <option value="United Arab Emirates">
                      United Arab Emirates
                    </option>
                    <option value="Saudi Arabia">Saudi Arabia</option>
                    <option value="Oman">Oman</option>
                    <option value="Kuwait">Kuwait</option>
                    <option value="Qatar">Qatar</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="Kenya">Kenya</option>
                    <option value="Tanzania">Tanzania</option>
                    <option value="Ethiopia">Ethiopia</option>
                    <option value="Bangladesh">Bangladesh</option>
                    <option value="Uzbekistan">Uzbekistan</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                    <option value="Other">Other Country</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="Medical Notes (Optional)"/>
                  </label>
                  <textarea
                    rows={2}
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder={uiLabel("Any prior diagnoses or medical questions...")}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B5C4C]"
                  />
                </div>

                {/* File Attachment */}
                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    <UiCopy value="Attach Scans / Reports (Optional)"/>
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    aria-label={uiLabel("Attach scans or reports")}
                    accept=".pdf,.jpg,.jpeg,.png,.txt"
                    onChange={handleFileChange}
                    className="block w-full"
                  />
                  <p className="mt-2 text-sm text-slate-500">
                    <UiCopy value="Maximum 20 MB. PDF, JPG, PNG or TXT."/>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#0B5C4C] hover:bg-[#0B5C4C] disabled:opacity-50 text-white font-medium text-xs py-3 rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  {submitting ? (
                    <span><UiCopy value="Registering Case..."/></span>
                  ) : (
                    <>
                      <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span><UiCopy value="Request 24-48h Hospital quotes"/></span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Success confirmation */
              <div className="p-4 text-center space-y-3 border-t border-slate-200/80">
                <CheckCircle2
                  strokeWidth={1.35}
                  className="w-8 h-8 text-[#0B5C4C] mx-auto"
                />
                <div>
                  <div className="text-xs font-medium text-[#0B5C4C] uppercase tracking-wider">
                    <UiCopy value="Inquiry Created"/>
                  </div>
                  <h4 className="font-medium text-sm text-slate-900 mt-0.5">
                    <UiCopy value="Case Tracking Reference"/>
                  </h4>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <span className="font-mono text-base font-medium text-[#0B5C4C]">
                      {createdCaseNumber}
                    </span>
                    <button
                      type="button"
                      onClick={copyCode}
                      className="p-1 text-slate-500 hover:text-[#0B5C4C]"
                      title={uiLabel("Copy code")}
                    >
                      {copied ? (
                        <Check
                          strokeWidth={1.35}
                          className="w-3.5 h-3.5 text-emerald-600"
                        />
                      ) : (
                        <Copy strokeWidth={1.35} className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <UiCopy value="Coordinator Priya Sharma will review your details and issue itemized hospital options shortly."/>
                </p>
                <div className="pt-1">
                  <a
                    href={`https://wa.me/911140844500?text=${encodeURIComponent(
                      `Hello MedBridge India, I just requested a quote for ${treatment.name} (Case: ${createdCaseNumber}).`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] text-white py-2 px-3 rounded-xl font-medium text-xs shadow-xs"
                  >
                    <PhoneCall strokeWidth={1.35} className="w-3.5 h-3.5" />
                    <span><UiCopy value="WhatsApp Coordinator Now"/></span>
                  </a>
                </div>
              </div>
            )}

            {/* Helpline Footer */}
            <div className="border-t border-slate-200/80 pt-3 text-center space-y-1">
              <div className="text-xs text-slate-500">
                <UiCopy value="Need immediate clinical consultation?"/>
              </div>
              <div className="text-xs font-medium text-[#0B1F3A] flex items-center justify-center gap-1.5">
                <PhoneCall
                  strokeWidth={1.35}
                  className="w-3.5 h-3.5 text-[#0B5C4C]"
                />
                <span>+91 11 4084 4500 (24/7 Desk)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Global Quote Modal */}
      <QuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        defaultProcedure={treatment.name}
        defaultSpecialty={treatment.specialtyCategory}
        defaultHospitalId={selectedHospital?.id}
        defaultHospitalName={selectedHospital?.name}
        defaultDoctorId={selectedDoctor?.id}
        defaultDoctorName={selectedDoctor?.name}
      />
    </>
  );
}
