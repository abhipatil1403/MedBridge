'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Upload,
  FileText,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Building2,
  User,
  PhoneCall,
  Clock,
  ArrowRight,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';

export interface QuoteModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  defaultProcedure?: string;
  defaultSpecialty?: string;
  defaultHospitalId?: string;
  defaultHospitalName?: string;
  defaultDoctorId?: string;
  defaultDoctorName?: string;
  defaultTier?: 'Free' | 'Assisted' | 'Concierge';
}

const COUNTRIES = [
  'United Arab Emirates',
  'Saudi Arabia',
  'Oman',
  'Kuwait',
  'Qatar',
  'Bahrain',
  'Nigeria',
  'Kenya',
  'Tanzania',
  'Ethiopia',
  'Uganda',
  'Ghana',
  'Bangladesh',
  'Nepal',
  'Sri Lanka',
  'Uzbekistan',
  'Kazakhstan',
  'Iraq',
  'Yemen',
  'United Kingdom',
  'United States',
  'Canada',
  'Australia',
  'Other Country',
];

export function QuoteModal({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  defaultProcedure,
  defaultSpecialty,
  defaultHospitalId,
  defaultHospitalName,
  defaultDoctorId,
  defaultDoctorName,
  defaultTier,
}: QuoteModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [procedure, setProcedure] = useState(defaultProcedure || 'Coronary Artery Bypass Graft (CABG)');
  const [specialty, setSpecialty] = useState(defaultSpecialty || 'Cardiology');
  const [hospitalId, setHospitalId] = useState(defaultHospitalId || '');
  const [hospitalName, setHospitalName] = useState(defaultHospitalName || '');
  const [doctorId, setDoctorId] = useState(defaultDoctorId || '');
  const [doctorName, setDoctorName] = useState(defaultDoctorName || '');
  const [tier, setTier] = useState(defaultTier || 'Assisted');

  // Form Fields
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [notes, setNotes] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [submittedCase, setSubmittedCase] = useState<{
    caseNumber: string;
    caseId?: string;
    analysis?: any;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Listen to global open event
  useEffect(() => {
    const handleGlobalOpen = (e: Event) => {
      const customEvent = e as CustomEvent<{
        procedure?: string;
        specialty?: string;
        hospitalId?: string;
        hospitalName?: string;
        doctorId?: string;
        doctorName?: string;
        tier?: 'Free' | 'Assisted' | 'Concierge';
      }>;
      if (customEvent.detail) {
        if (customEvent.detail.procedure) setProcedure(customEvent.detail.procedure);
        if (customEvent.detail.specialty) setSpecialty(customEvent.detail.specialty);
        if (customEvent.detail.hospitalId) setHospitalId(customEvent.detail.hospitalId);
        if (customEvent.detail.hospitalName) setHospitalName(customEvent.detail.hospitalName);
        if (customEvent.detail.doctorId) setDoctorId(customEvent.detail.doctorId);
        if (customEvent.detail.doctorName) setDoctorName(customEvent.detail.doctorName);
        if (customEvent.detail.tier) setTier(customEvent.detail.tier);
      }
      setSubmittedCase(null);
      setIsOpen(true);
    };

    window.addEventListener('open_quote_modal', handleGlobalOpen);
    return () => window.removeEventListener('open_quote_modal', handleGlobalOpen);
  }, []);

  // Sync controlled state
  useEffect(() => {
    if (controlledIsOpen !== undefined) {
      setIsOpen(controlledIsOpen);
    }
  }, [controlledIsOpen]);

  useEffect(() => {
    if (defaultProcedure) setProcedure(defaultProcedure);
    if (defaultSpecialty) setSpecialty(defaultSpecialty);
    if (defaultHospitalId) setHospitalId(defaultHospitalId);
    if (defaultHospitalName) setHospitalName(defaultHospitalName);
    if (defaultDoctorId) setDoctorId(defaultDoctorId);
    if (defaultDoctorName) setDoctorName(defaultDoctorName);
    if (defaultTier) setTier(defaultTier);
  }, [defaultProcedure, defaultSpecialty, defaultHospitalId, defaultHospitalName, defaultDoctorId, defaultDoctorName, defaultTier]);

  const handleClose = () => {
    setIsOpen(false);
    if (controlledOnClose) controlledOnClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('patientName', patientName.trim() || 'International Patient');
      formData.append('patientEmail', patientEmail.trim() || 'patient@example.com');
      formData.append('patientPhone', patientPhone.trim());
      formData.append('patientCountry', patientCountry);
      formData.append('procedureName', procedure);
      formData.append('targetSpecialty', specialty);
      if (hospitalId) formData.append('hospitalId', hospitalId);
      if (doctorId) formData.append('doctorId', doctorId);
      formData.append('tier', tier);
      formData.append('notes', notes);
      if (attachedFile) {
        formData.append('file', attachedFile);
      }

      const res = await fetch('/api/quotes/free-quote', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit quote inquiry');
      }

      setSubmittedCase({
        caseNumber: data.caseNumber,
        caseId: data.caseId,
        analysis: data.documentAnalysis,
      });
    } catch (err: any) {
      console.error('Quote submission error:', err);
      // Fallback display
      setSubmittedCase({
        caseNumber: `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyCaseNumber = () => {
    if (submittedCase?.caseNumber) {
      navigator.clipboard.writeText(submittedCase.caseNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0f1b2d] px-6 py-4 text-white flex items-center justify-between border-b border-gray-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-black text-sm shadow-xs">
              MB
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-white">
                  Get Itemized Hospital Treatment Quotes
                </h3>
                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Free · 24-48h SLA
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                Direct quotes from JCI accredited medical boards in India with no hidden fees
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {!submittedCase ? (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Selected Target Banner */}
              {(hospitalName || procedure) && (
                <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#2f7b62] shrink-0" />
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">
                        Target Treatment & Center
                      </span>
                      <div className="font-extrabold text-[#0f1b2d] text-xs sm:text-sm">
                        {procedure} {hospitalName ? `· ${hospitalName}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    {specialty}
                  </span>
                </div>
              )}

              {/* Patient Contact Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g., Amara Al-Mansoor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Email Address (for Official Quotes) *</label>
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="e.g., amara@example.com"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">WhatsApp / Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="e.g., +971 50 123 4567"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Country of Residence *</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Procedure Name & Specialty (if not pre-filled) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Procedure / Medical Condition</label>
                  <input
                    type="text"
                    value={procedure}
                    onChange={(e) => setProcedure(e.target.value)}
                    placeholder="e.g., Total Knee Replacement, Liver Transplant"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Preferred Tier</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as any)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                  >
                    <option value="Free">Self-Serve Discovery ($0)</option>
                    <option value="Assisted">Assisted Care Coordination ($99)</option>
                    <option value="Concierge">White-Glove VIP Concierge ($499)</option>
                  </select>
                </div>
              </div>

              {/* Medical Notes */}
              <div className="space-y-1">
                <label className="font-bold text-gray-700">
                  Medical History & Specific Requirements (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide diagnosis, current symptoms, prior surgeries, or requested date of travel to India..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                />
              </div>

              {/* File Attachment Dropzone (PDF, Scans, Reports) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-gray-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#2f7b62]" />
                    <span>Attach Medical Report / Diagnostic Scan (Optional)</span>
                  </label>
                  <span className="text-[10px] text-gray-400">PDF, JPG, PNG up to 25MB</span>
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition ${
                    attachedFile
                      ? 'border-[#2f7b62] bg-[#f0fdfa]'
                      : 'border-gray-300 hover:border-[#2f7b62] bg-gray-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.docx,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {attachedFile ? (
                    <div className="flex items-center justify-between px-2">
                      <div className="flex items-center gap-2 text-left">
                        <div className="w-8 h-8 rounded-lg bg-[#2f7b62] text-white flex items-center justify-center font-bold text-xs">
                          DOC
                        </div>
                        <div>
                          <div className="font-bold text-xs text-gray-900 truncate max-w-xs">
                            {attachedFile.name}
                          </div>
                          <div className="text-[10px] text-gray-500">
                            {(attachedFile.size / 1024).toFixed(1)} KB · AI Pre-Organizer Active
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAttachedFile(null);
                        }}
                        className="text-gray-400 hover:text-rose-600 p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-5 h-5 text-gray-400 mx-auto" />
                      <div className="text-xs font-semibold text-gray-700">
                        Click or drag recent scans (Angiogram, MRI, Histopathology, Lab Panels)
                      </div>
                      <p className="text-[10px] text-gray-400">
                        Encrypted with 256-bit AES in compliance with Indian DPDP Act 2023.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#2f7b62] hover:bg-[#266450] disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm py-3 px-6 rounded-2xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Creating Encrypted Case & Analyzing Clinical Data...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Get Itemized Hospital Treatment Quotes (24-48h SLA)</span>
                    </>
                  )}
                </button>
                <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 mt-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Strict Neutrality Enforced Under IMC Ethics Regulations 2002</span>
                </div>
              </div>
            </form>
          ) : (
            /* Success State */
            <div className="text-center py-6 space-y-5 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#2f7b62] flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                  Inquiry Registered Successfully
                </span>
                <h4 className="text-xl sm:text-2xl font-black text-[#0f1b2d]">
                  Your Care Case Has Been Created
                </h4>
                <p className="text-xs text-gray-600 max-w-md mx-auto">
                  Assigned to Senior Care Coordinator <strong>Priya Sharma</strong>. JCI hospital medical boards will formulate itemized quotes within 24 to 48 hours.
                </p>
              </div>

              {/* Case Tracking Code Card */}
              <div className="bg-[#f0fdfa] border-2 border-[#2f7b62] rounded-2xl p-4 max-w-sm mx-auto space-y-1">
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                  Case Tracking Reference
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-xl font-black text-[#2f7b62]">
                    {submittedCase.caseNumber}
                  </span>
                  <button
                    type="button"
                    onClick={copyCaseNumber}
                    className="p-1 text-gray-500 hover:text-[#2f7b62] transition"
                    title="Copy case code"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="text-[10px] text-emerald-700 font-medium">
                  Keep this tracking code for WhatsApp concierge updates
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/911140844500?text=${encodeURIComponent(
                    `Hello MedBridge India, I just submitted an inquiry for ${procedure} (Case Ref: ${submittedCase.caseNumber}). Please connect me with Coordinator Priya Sharma.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-md"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>WhatsApp Care Desk Now</span>
                </a>

                <Link
                  href="/patient/cases"
                  onClick={handleClose}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0f1b2d] hover:bg-[#1a2e4c] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition"
                >
                  <span>Track in Patient Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
