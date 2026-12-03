'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import {
  Plane,
  FileCheck2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  ShieldCheck,
  Building2,
  User,
  Users,
  AlertCircle,
  PhoneCall,
  Calendar,
  Sparkles,
  MapPin,
  Car,
  FileText,
  Printer,
} from 'lucide-react';

export default function MedicalVisaPage() {
  const [patientName, setPatientName] = useState('Amara Al-Mansoor');
  const [passportNumber, setPassportNumber] = useState('N78492019');
  const [patientCountry, setPatientCountry] = useState('United Arab Emirates');
  const [hospitalName, setHospitalName] = useState('BLK-Max Super Speciality Hospital');
  const [treatingDoctor, setTreatingDoctor] = useState('Dr. Rajesh Sharma (Director - Pediatric & Adult Cardiothoracic Surgery)');
  const [attendants, setAttendants] = useState([
    { name: 'Tariq Al-Mansoor', relation: 'Spouse', passport: 'N78492020' },
  ]);
  const [procedureName, setProcedureName] = useState('Coronary Artery Bypass Graft (CABG)');
  const [admissionDate, setAdmissionDate] = useState('2026-12-10');
  const [letterGenerated, setLetterGenerated] = useState(false);

  return (
    <PortalShell
      role="patient"
      title="Medical Visa (e-Med) & Trip Concierge"
      subtitle="Official hospital visa invitation letters, immigration compliance, and airport tarmac reception."
    >
      <div className="space-y-8 max-w-6xl">
        {/* 1. Header Hero Card */}
        <div className="bg-gradient-to-r from-[#0f1b2d] to-[#17253a] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-emerald-500/10 transform skew-x-12 pointer-events-none" />
          <div className="relative z-10 space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Government of India e-Medical Visa Protocol</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Indian Medical Visa (e-Med) & Arrival Logistics
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              India grants rapid 60-day triple-entry e-Medical Visas for international patients, with up to two accompanying family attendants (e-Medical Attendant Visa). All visa clearance requires an official Hospital Invitation Letter on registered hospital letterhead.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href="https://indianvisaonline.gov.in/evisa/tvoa.html"
                target="_blank"
                rel="noreferrer"
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition shadow"
              >
                <span>Open Official Indian Visa Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href="https://wa.me/919811122222?text=Hello%20MedBridge%20Team%2C%20I%20need%20urgent%20assistance%20with%20my%20Indian%20Medical%20Visa."
                target="_blank"
                rel="noreferrer"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 transition"
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp Visa Desk (+91 98111 22222)</span>
              </a>
            </div>
          </div>
        </div>

        {/* 2. Step-by-Step Medical Visa Clearance Stepper */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                4-Stage Clearance Pathway
              </span>
              <h2 className="text-lg font-bold text-gray-900 mt-0.5">
                How Your Indian e-Medical Visa is Processed
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Average Processing: 48–72 Hours
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Scan Upload & Review',
                status: 'Completed',
                statusColor: 'text-emerald-700 bg-emerald-50',
                desc: 'Your medical reports and passport scans are reviewed by the hospital international board.',
              },
              {
                step: '02',
                title: 'Hospital Invitation Letter',
                status: 'Ready to Download',
                statusColor: 'text-[#2f7b62] bg-[#f0fdfa] border border-[#2f7b62]/20',
                desc: 'Accredited hospital issues official letterhead document with doctor signature and embassy tracking code.',
              },
              {
                step: '03',
                title: 'Online eVisa Filing',
                status: 'Action Required',
                statusColor: 'text-amber-700 bg-amber-50',
                desc: 'Submit application on indianvisaonline.gov.in. Upload passport photo and the hospital invitation letter.',
              },
              {
                step: '04',
                title: 'Visa Grant & Tarmac Pickup',
                status: 'Pending Submission',
                statusColor: 'text-gray-500 bg-gray-100',
                desc: 'Receive Electronic Travel Authorization (ETA). Delhi Mobility partner meets you at arrival gate.',
              },
            ].map((st) => (
              <div
                key={st.step}
                className="bg-[#f8faf9] rounded-2xl p-4 border border-gray-200 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-black text-[#2f7b62]/30">{st.step}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${st.statusColor}`}>
                      {st.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-gray-900">{st.title}</h4>
                  <p className="text-xs text-gray-600 leading-relaxed">{st.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Official Hospital Medical Visa Invitation Letter Preview */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                Official Embassy Document
              </span>
              <h2 className="text-lg font-bold text-gray-900 mt-0.5">
                Hospital Medical Visa Invitation Letter
              </h2>
              <p className="text-xs text-gray-500">
                Generated directly on accredited hospital letterhead for submission to Indian Visa Online.
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>

          {/* Letterhead Preview Box */}
          <div className="bg-white border-2 border-gray-300 rounded-2xl p-6 sm:p-10 shadow-md font-sans text-xs space-y-5 print:border-none print:shadow-none">
            {/* Header of Letterhead */}
            <div className="flex items-start justify-between border-b-2 border-[#2f7b62] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#2f7b62] flex items-center justify-center text-white font-bold">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-black text-base text-gray-900">{hospitalName}</h3>
                </div>
                <p className="text-[11px] text-gray-500">
                  International Patients Department · JCI & NABH Accredited Tertiary Center
                </p>
                <p className="text-[10px] text-gray-400">
                  Pusa Road, Karol Bagh, New Delhi 110005, India · Reg No: DL/NABH/2026/8941
                </p>
              </div>

              <div className="text-right space-y-1">
                <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 text-[#2f7b62] font-mono text-[10px] font-bold px-2 py-1 rounded">
                  Ref: BLK/MED-VISA/2026/0491
                </div>
                <div className="text-[10px] text-gray-500">Date: November 21, 2026</div>
              </div>
            </div>

            {/* Letter Body */}
            <div className="space-y-3.5 text-gray-800 leading-relaxed">
              <div className="font-bold">
                TO: THE VISA OFFICER<br />
                HIGH COMMISSION / EMBASSY OF INDIA<br />
                ABU DHABI / DUBAI, UNITED ARAB EMIRATES
              </div>

              <div className="font-bold uppercase tracking-wider text-[#2f7b62] pt-1">
                SUBJECT: MEDICAL VISA (e-MED) INVITATION FOR {patientName} (PASSPORT NO: {passportNumber})
              </div>

              <p>Dear Sir / Madam,</p>

              <p>
                This is to officially certify that <strong>{patientName}</strong>, a citizen of <strong>{patientCountry}</strong> bearing Passport Number <strong>{passportNumber}</strong>, has been clinically evaluated by our senior medical board and accepted for tertiary surgical treatment at our hospital.
              </p>

              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-500">Proposed Procedure:</span>{' '}
                  <strong className="text-gray-900">{procedureName}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Treating Specialist:</span>{' '}
                  <strong className="text-gray-900">{treatingDoctor}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Provisional Admission Date:</span>{' '}
                  <strong className="text-gray-900">{admissionDate}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Expected Length of Stay:</span>{' '}
                  <strong className="text-gray-900">7 Days Inpatient + 10 Days Local Recovery</strong>
                </div>
              </div>

              <p>
                In view of the nature of the surgery and post-operative monitoring required, the patient necessitates medical and personal assistance. In accordance with the Government of India immigration provisions, we request the grant of an <strong>e-Medical Attendant Visa (MEDX)</strong> for the following accompanying attendant:
              </p>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs">
                {attendants.map((att, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div>
                      <strong>{att.name}</strong> ({att.relation})
                    </div>
                    <div className="text-gray-600 font-mono">Passport No: {att.passport}</div>
                  </div>
                ))}
              </div>

              <p>
                We kindly request your esteemed office to grant the e-Medical Visa to the patient and the e-Medical Attendant Visa to the companion on an expedited basis to facilitate timely surgical intervention.
              </p>

              <div className="pt-4 flex items-end justify-between border-t border-gray-200">
                <div className="space-y-1">
                  <div className="font-bold text-gray-900">Dr. Rajesh Sharma</div>
                  <div className="text-[11px] text-gray-500">Director, Cardiothoracic Surgery</div>
                  <div className="text-[10px] text-gray-400">BLK-Max Super Speciality Hospital, New Delhi</div>
                </div>

                <div className="text-center p-2 border border-emerald-300 rounded-xl bg-emerald-50 text-[10px] text-[#2f7b62] font-mono">
                  [OFFICIAL HOSPITAL EMBASSY SEAL]<br />
                  VERIFIED: DL/HOSP/2026
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Airport Arrival & Delhi Mobility Logistics */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-[#2f7b62]" />
            <h2 className="text-lg font-bold text-gray-900">
              Ground Logistics & Airport Reception
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#f8faf9] p-5 rounded-2xl border border-gray-200 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-white border flex items-center justify-center text-[#2f7b62] shadow-2xs">
                <Plane className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-gray-900">Airport Tarmac Pickup</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                Delhi Mobility dispatch meets patient and family at Indira Gandhi International Airport (Terminal 3) arrival gates with a personalized name placard.
              </p>
              <div className="text-[11px] font-semibold text-[#2f7b62]">
                Flight: EK-510 (Emirates) · Terminal 3
              </div>
            </div>

            <div className="bg-[#f8faf9] p-5 rounded-2xl border border-gray-200 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-white border flex items-center justify-center text-[#2f7b62] shadow-2xs">
                <Car className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-gray-900">Chauffeured Hospital Transfer</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                Private air-conditioned Toyota Innova Crysta transfer directly from airport to hospital admission lounge or companion hotel.
              </p>
              <div className="text-[11px] font-semibold text-gray-700">
                Driver: Satnam Singh · Dispatched
              </div>
            </div>

            <div className="bg-[#f8faf9] p-5 rounded-2xl border border-gray-200 space-y-3">
              <div className="w-8 h-8 rounded-xl bg-white border flex items-center justify-center text-[#2f7b62] shadow-2xs">
                <Users className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-gray-900">Companion Hotel Lodging</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                Partner hotel suites located within 500 meters of hospital with customized halal / continental dining and 24/7 concierge.
              </p>
              <div className="text-[11px] font-semibold text-emerald-700">
                Hotel: Radisson Blu Marina (Connaught Place)
              </div>
            </div>
          </div>
        </div>

        {/* 5. Essential Guidelines & Checklists */}
        <div className="bg-[#f0fdfa] rounded-3xl p-6 sm:p-8 border border-[#2f7b62]/30 space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#2f7b62]" />
            <h3 className="font-bold text-base text-gray-900">
              Essential Travel Checklist for India Entry
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-700">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62] flex-shrink-0 mt-0.5" />
              <span><strong>Passport Validity:</strong> Ensure your passport has at least 6 months validity from arrival date and 2 blank pages.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62] flex-shrink-0 mt-0.5" />
              <span><strong>Attendants Allowed:</strong> Up to 2 companions can enter under e-Medical Attendant Visa linked to your case number.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62] flex-shrink-0 mt-0.5" />
              <span><strong>Yellow Fever Card:</strong> Mandatory only for travelers arriving from or transiting through endemic African/South American nations.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2f7b62] flex-shrink-0 mt-0.5" />
              <span><strong>Currency Regulations:</strong> You may carry foreign currency freely; amounts exceeding $5,000 cash require a customs declaration.</span>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
