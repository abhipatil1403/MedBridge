'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Video,
  FileText,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
  Upload,
  User,
  MapPin,
  Building2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Globe2,
} from 'lucide-react';
import { Doctor } from '@/types/database';
import { PriceDisplay } from '@/components/price-display';
import { SafeImage } from '@/components/safe-image';

interface ConsultBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultType: 'video' | 'written_opinion';
  doctor?: Doctor | null;
  availableDoctors?: Doctor[];
}

const DEFAULT_DOC_IMG =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

const POPULAR_COUNTRIES = [
  'United Arab Emirates',
  'Saudi Arabia',
  'Oman',
  'Kuwait',
  'Qatar',
  'United Kingdom',
  'United States',
  'Kenya',
  'Nigeria',
  'Bangladesh',
  'Uzbekistan',
  'Tanzania',
  'Ethiopia',
  'Canada',
  'Australia',
  'Other',
];

type TimezoneKey = 'GST' | 'EAT' | 'WAT' | 'GMT' | 'IST';

const TIMEZONE_SLOTS: Record<TimezoneKey, { name: string; slots: string[] }> = {
  GST: {
    name: 'GST (Gulf Standard Time, UTC+4 - Dubai, Riyadh, Muscat)',
    slots: [
      '08:30 AM - 09:00 AM GST (Morning Slot)',
      '01:00 PM - 01:30 PM GST (Mid-Day Slot)',
      '04:30 PM - 05:00 PM GST (Prime Gulf Evening)',
      '07:00 PM - 07:30 PM GST (Night Slot)',
    ],
  },
  EAT: {
    name: 'EAT (East Africa Time, UTC+3 - Nairobi, Addis Ababa, Kampala)',
    slots: [
      '07:30 AM - 08:00 AM EAT (Morning Slot)',
      '12:00 PM - 12:30 PM EAT (Afternoon Slot)',
      '03:30 PM - 04:00 PM EAT (Late Afternoon)',
      '06:00 PM - 06:30 PM EAT (Evening Slot)',
    ],
  },
  WAT: {
    name: 'WAT (West Africa Time, UTC+1 - Lagos, Abuja, Accra)',
    slots: [
      '05:30 AM - 06:00 AM WAT (Early Morning)',
      '10:00 AM - 10:30 AM WAT (Morning Slot)',
      '01:30 PM - 02:00 PM WAT (Afternoon Slot)',
      '04:00 PM - 04:30 PM WAT (Late Afternoon Slot)',
    ],
  },
  GMT: {
    name: 'GMT (Greenwich Mean Time, UTC+0 - London, Dublin)',
    slots: [
      '04:30 AM - 05:00 AM GMT (Early Slot)',
      '09:00 AM - 09:30 AM GMT (Morning Slot)',
      '12:30 PM - 01:00 PM GMT (Lunchtime Slot)',
      '03:00 PM - 03:30 PM GMT (Afternoon Slot)',
    ],
  },
  IST: {
    name: 'IST (India Standard Time, UTC+5:30 - New Delhi, Mumbai)',
    slots: [
      '10:00 AM - 10:30 AM IST (Morning Slot)',
      '02:30 PM - 03:00 PM IST (Afternoon Slot)',
      '06:00 PM - 06:30 PM IST (Evening / Gulf Friendly)',
      '08:30 PM - 09:00 PM IST (Night / US Friendly)',
    ],
  },
};

export function ConsultBookingModal({
  isOpen,
  onClose,
  consultType = 'video',
  doctor: initialDoctor,
  availableDoctors = [],
}: ConsultBookingModalProps) {
  const router = useRouter();
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDoctor?.id || '');
  const currentDoctor = (selectedDocId ? availableDoctors.find((d) => d.id === selectedDocId) : null) || initialDoctor;

  // Form Fields
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [selectedTimezone, setSelectedTimezone] = useState<TimezoneKey>('GST');
  const [slotDate, setSlotDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [slotTime, setSlotTime] = useState(TIMEZONE_SLOTS.GST.slots[0]);
  const [medicalQuestion, setMedicalQuestion] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [complianceAgreed, setComplianceAgreed] = useState(true);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCase, setConfirmedCase] = useState<{ id: string; number: string } | null>(null);

  if (!isOpen) return null;

  const isVideo = consultType === 'video';
  const consultFeeUsd = isVideo ? currentDoctor?.teleconsult_fee_usd || 35 : 119;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!complianceAgreed) {
      setErrorMsg('Please accept the teleconsultation compliance terms.');
      return;
    }

    if (!medicalQuestion.trim()) {
      setErrorMsg('Please describe your medical condition or question.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Create case & consultation record
      const res = await fetch('/api/cases/book-consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consultType,
          doctorId: currentDoctor?.id || null,
          doctorName: currentDoctor?.full_name || 'Senior Specialist',
          doctorSpecialty: currentDoctor?.specialty || 'General Specialist',
          doctorCity: currentDoctor?.city || 'Delhi NCR',
          hospitalId: currentDoctor?.primary_hospital_id || null,
          hospitalName: currentDoctor?.hospital_affiliation_name || null,
          teleconsultFeeUsd: consultFeeUsd,
          slotDate: isVideo ? slotDate : 'Guaranteed Within 48 Hours',
          slotTime: isVideo ? slotTime : 'Written Report Delivery',
          patientName: patientName || 'International Patient',
          patientEmail,
          patientPhone: patientPhone || '',
          patientCountry,
          conditionNotes: medicalQuestion,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to book consultation');
      }

      const caseId = data.caseId;
      const caseNumber = data.caseNumber;

      // 2. If file is selected, upload to case-vault
      if (selectedFile && caseId) {
        try {
          const formData = new FormData();
          formData.append('file', selectedFile);
          formData.append('caseId', caseId);
          formData.append('category', 'discharge_summary');
          const uploadRes = await fetch('/api/vault/upload', {
            method: 'POST',
            body: formData,
          });
          if(!uploadRes.ok) throw new Error('Report upload failed');
        } catch (uploadErr) {
          setErrorMsg('Request created. Upload your report again from the case tracker.');
        }
      }

      setConfirmedCase({ id: caseId, number: caseNumber });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit consultation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-[#0f1b2d] text-white p-5 sm:p-6 flex items-start justify-between relative">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#2f7b62] flex items-center justify-center text-white flex-shrink-0 shadow">
              {isVideo ? <Video className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {isVideo ? 'Live Video Teleconsultation' : '48-Hour Written Second Opinion'}
                </span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-emerald-400 font-bold">
                  <PriceDisplay amountUsd={consultFeeUsd} size="xs" showBaseUsdHint={false} />
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                {isVideo ? 'Schedule Video Consultation' : 'Request Written Second Opinion'}
              </h2>
              <p className="text-xs text-gray-300 mt-0.5">
                {isVideo
                  ? '30-minute direct video call with board-certified Indian surgical head.'
                  : 'Comprehensive chart & scan review with official signed recommendation.'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-xs">
          {confirmedCase ? (
            /* Confirmation Success State */
            <div className="text-center py-6 space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-[#2f7b62] mx-auto flex items-center justify-center shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs uppercase font-extrabold text-[#2f7b62] tracking-wider">
                  Consultation Request Confirmed
                </span>
                <h3 className="text-2xl font-black text-[#0f1b2d]">
                  Case {confirmedCase.number}
                </h3>
                <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
                  Your {isVideo ? 'video appointment' : 'second opinion'} with{' '}
                  <strong className="text-gray-900">Dr. {currentDoctor?.full_name || 'Senior Specialist'}</strong> has been registered. Our international clinical desk will coordinate your slot via email & WhatsApp.
                </p>
              </div>

              <div className="bg-[#f0fdfa] border border-[#2f7b62]/20 rounded-2xl p-4 max-w-md mx-auto text-left space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#0f1b2d] text-xs">
                  <Sparkles className="w-4 h-4 text-[#2f7b62]" />
                  <span>Next Steps for International Patients</span>
                </div>
                <ul className="space-y-1 text-gray-600 text-[11px] list-disc list-inside">
                  <li>Coordinator Priya Sharma will verify calendar slot within 2 hours.</li>
                  <li>Secure encrypted meeting link or opinion draft posted in your portal.</li>
                  <li>Hospital quotation and medical visa letter can be triggered instantly.</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/patient/cases/${confirmedCase.id}`);
                  }}
                  className="w-full sm:w-auto bg-[#2f7b62] hover:bg-[#266450] text-white px-6 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow"
                >
                  <span>Open Patient Case Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto border border-gray-300 text-gray-700 hover:bg-gray-50 px-5 py-3 rounded-xl font-semibold text-xs"
                >
                  Back to Directory
                </button>
              </div>
            </div>
          ) : (
            /* Booking Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Doctor Summary Banner */}
              {currentDoctor ? (
                <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={currentDoctor.image_url || DEFAULT_DOC_IMG}
                      fallbackSrc={DEFAULT_DOC_IMG}
                      alt={currentDoctor.full_name}
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-200 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-gray-900 text-xs truncate">
                        Dr. {currentDoctor.full_name}
                      </h4>
                      <p className="text-[11px] text-[#2f7b62] font-semibold truncate">
                        {currentDoctor.specialty} · {currentDoctor.years_of_experience || 20}+ Yrs Exp
                      </p>
                      <p className="text-[10px] text-gray-500 truncate">
                        {currentDoctor.hospital_affiliation_name || 'Accredited Hospital'}, {currentDoctor.city}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] text-gray-500 block">Consultation Fee</span>
                    <PriceDisplay amountUsd={consultFeeUsd} size="sm" className="font-black text-[#2f7b62]" />
                  </div>
                </div>
              ) : availableDoctors.length > 0 ? (
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Select Preferred Specialist</label>
                  <select
                    value={selectedDocId}
                    onChange={(e) => setSelectedDocId(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    <option value="">-- Choose Board-Certified Specialist --</option>
                    {availableDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        Dr. {doc.full_name} ({doc.specialty} - {doc.hospital_affiliation_name || doc.city})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {/* Timing / Slot Selection with Timezone Picker */}
              {isVideo ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#2f7b62]" />
                        <span>Date</span>
                      </label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().split('T')[0]}
                        value={slotDate}
                        onChange={(e) => setSlotDate(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
                        <Globe2 className="w-3.5 h-3.5 text-[#2f7b62]" />
                        <span>Your Timezone</span>
                      </label>
                      <select
                        value={selectedTimezone}
                        onChange={(e) => {
                          const tz = e.target.value as TimezoneKey;
                          setSelectedTimezone(tz);
                          setSlotTime(TIMEZONE_SLOTS[tz].slots[0]);
                        }}
                        className="w-full bg-gray-50 border border-gray-300 rounded-xl px-2.5 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none font-semibold text-gray-900"
                      >
                        <option value="GST">GST (Gulf, UTC+4)</option>
                        <option value="EAT">EAT (East Africa, UTC+3)</option>
                        <option value="WAT">WAT (West Africa, UTC+1)</option>
                        <option value="GMT">GMT (UK/Europe, UTC+0)</option>
                        <option value="IST">IST (India, UTC+5:30)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#2f7b62]" />
                        <span>Time Window</span>
                      </label>
                      <select
                        value={slotTime}
                        onChange={(e) => setSlotTime(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-300 rounded-xl px-2.5 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                      >
                        {TIMEZONE_SLOTS[selectedTimezone].slots.map((t, idx) => (
                          <option key={idx} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="text-[10px] text-gray-500 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100 flex items-center gap-1">
                    <span>Selected: <strong>{slotTime}</strong> on {slotDate}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-[#f0fdfa] border border-[#2f7b62]/20 rounded-2xl p-3.5 flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#2f7b62] flex-shrink-0" />
                  <div>
                    <span className="font-bold text-[#0f1b2d] block text-xs">
                      Guaranteed 48-Hour Turnaround Time
                    </span>
                    <p className="text-[11px] text-gray-600">
                      Detailed written diagnosis, surgical necessity review, and alternative treatment options delivered to your portal within 48 hours of scan submission.
                    </p>
                  </div>
                </div>
              )}

              {/* Patient Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Tariq Al-Mansoor"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Country of Residence *</label>
                  <select
                    value={patientCountry}
                    onChange={(e) => setPatientCountry(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  >
                    {POPULAR_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="tariq@example.com"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">WhatsApp / Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="+971 50 123 4567"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                  />
                </div>
              </div>

              {/* Clinical Question / Case Summary */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Primary Medical Question or Diagnosis *
                </label>
                <textarea
                  rows={3}
                  required
                  value={medicalQuestion}
                  onChange={(e) => setMedicalQuestion(e.target.value)}
                  placeholder="Describe your current diagnosis, recommended surgery, symptoms, or specific questions for the doctor..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              {/* Attach Medical Report / Scans */}
              <div>
                <label className="block font-bold text-gray-700 mb-1 flex items-center justify-between">
                  <span>Attach Medical Reports / Imaging Scans (Optional)</span>
                  <span className="text-[10px] text-gray-400 font-normal">PDF, JPG, PNG, TXT up to 25MB</span>
                </label>
                <div className="border border-dashed border-gray-300 rounded-2xl p-3 bg-gray-50 text-center hover:bg-gray-100 transition relative cursor-pointer">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.txt"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="flex items-center justify-center gap-2 text-gray-600">
                    <Upload className="w-4 h-4 text-[#2f7b62]" />
                    <span className="font-semibold text-xs">
                      {selectedFile ? selectedFile.name : 'Click or drag files here to upload'}
                    </span>
                  </div>
                  {selectedFile && (
                    <span className="text-[10px] text-[#2f7b62] font-bold block mt-1">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB · Ready for Vault
                    </span>
                  )}
                </div>
              </div>

              {/* Compliance & Telemedicine Guidelines Notice */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 text-[11px] text-amber-900 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={complianceAgreed}
                    onChange={(e) => setComplianceAgreed(e.target.checked)}
                    className="mt-0.5 rounded text-[#2f7b62] focus:ring-[#2f7b62]"
                  />
                  <span>
                    <strong>Telemedicine Ethics & Consent:</strong> I acknowledge that this teleconsultation/second opinion is conducted under Indian Medical Council (IMC) Telemedicine Practice Guidelines. It constitutes an advisory specialist opinion based on provided clinical documents and is non-binding for emergency clinical triage.
                  </span>
                </label>
              </div>

              {errorMsg && (
                <div className="bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                <div className="text-gray-500 text-[11px]">
                  Total: <PriceDisplay amountUsd={consultFeeUsd} size="sm" className="font-extrabold text-[#0f1b2d]" />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow"
                  >
                    {submitting ? (
                      <span>Processing...</span>
                    ) : (
                      <>
                        <span>{isVideo ? 'Confirm Appointment' : 'Submit Second Opinion'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
