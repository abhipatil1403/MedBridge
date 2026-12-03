'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Star,
  Building2,
  MapPin,
  HelpCircle,
  Stethoscope,
  Award,
} from 'lucide-react';
import { Doctor } from '@/types/database';
import { PriceDisplay } from '@/components/price-display';
import { SafeImage } from '@/components/safe-image';
import { ConsultBookingModal } from '@/components/consult-booking-modal';

const DEFAULT_DOC_IMG =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400';

export function SecondOpinionClient({ doctors }: { doctors: Doctor[] }) {
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [specialtyFilter, setSpecialtyFilter] = useState('All');

  const specialties = ['All', 'Cardiology', 'Oncology', 'Orthopedics', 'Neurosciences', 'Organ Transplants'];

  const filteredDoctors = doctors.filter((doc) => {
    if (specialtyFilter === 'All') return true;
    return (
      doc.specialty?.toLowerCase().includes(specialtyFilter.toLowerCase()) ||
      doc.areas_of_expertise?.some((e) => e.toLowerCase().includes(specialtyFilter.toLowerCase()))
    );
  });

  const openBooking = (doc?: Doctor) => {
    setSelectedDoctor(doc || null);
    setIsModalOpen(true);
  };

  return (
    <div className="bg-[#f8faf9] min-h-screen py-10 lg:py-12">
      <div className="container-custom space-y-12">
        {/* 1. Hero Banner */}
        <section className="bg-[#0f1b2d] text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-xl border border-gray-800">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#2f7b62]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>48-Hour Clinical Turnaround Guaranteed</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Written Second Opinion from <br />
              <span className="text-[#2f7b62]">India&apos;s Leading Surgeons</span>
            </h1>

            <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-2xl">
              Receive a comprehensive, board-certified written chart review and surgical necessity assessment from senior department heads at JCI & NABH accredited hospitals. Clear guidance before life-altering surgery.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-gray-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Fixed Transparent Fee: <PriceDisplay amountUsd={119} size="sm" className="font-bold text-white ml-1" /></span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Signed Clinical Assessment in 48h</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2f7b62]" />
                <span>Zero Travel Required</span>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openBooking(doctors[0])}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-7 py-3.5 rounded-xl font-bold text-sm flex items-center gap-2 transition shadow-lg"
              >
                <span>Request Written Second Opinion</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/video-consult"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3.5 rounded-xl font-semibold text-sm transition"
              >
                Prefer Live Video Call?
              </Link>
            </div>
          </div>
        </section>

        {/* 2. When to Request a Second Opinion */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-xs space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Clinical Clarity & Peace of Mind
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f1b2d] tracking-tight mt-1">
              When Should You Get an Independent Second Opinion?
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Over 30% of surgical recommendations can be safely managed with conservative therapy or less invasive robotic alternatives.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-[#f0fdfa] p-5 rounded-2xl border border-[#2f7b62]/20 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Stethoscope className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Major Surgery Recommended</h3>
              <p className="text-gray-600 leading-relaxed">
                Before proceeding with open-heart bypass, spinal disc fusion, or joint replacement, verify if minimally invasive robotic approaches are feasible.
              </p>
            </div>

            <div className="bg-[#f0fdfa] p-5 rounded-2xl border border-[#2f7b62]/20 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Complex Oncology Staging</h3>
              <p className="text-gray-600 leading-relaxed">
                Confirm tumor biopsy grading, molecular markers, immunotherapy eligibility, and multimodality radiation vs surgical resection pathways.
              </p>
            </div>

            <div className="bg-[#f0fdfa] p-5 rounded-2xl border border-[#2f7b62]/20 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Unclear or Conflicting Scans</h3>
              <p className="text-gray-600 leading-relaxed">
                Get senior radiologists and department heads to re-evaluate 3T MRI, PET-CT, or angiogram DICOM disks with high-definition multi-planar review.
              </p>
            </div>

            <div className="bg-[#f0fdfa] p-5 rounded-2xl border border-[#2f7b62]/20 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">High Western Healthcare Costs</h3>
              <p className="text-gray-600 leading-relaxed">
                Receive an itemized Indian hospital treatment plan with full surgical package pricing that can save up to 70–85% if surgery is warranted.
              </p>
            </div>
          </div>
        </section>

        {/* 3. How the 48-Hour Process Works */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-xs space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
              Simple 3-Step Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f1b2d] tracking-tight">
              How the Second Opinion Service Works
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200 space-y-3 relative">
              <div className="w-8 h-8 rounded-full bg-[#2f7b62] text-white font-extrabold flex items-center justify-center text-sm">
                1
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Upload Scans & Records</h3>
              <p className="text-gray-600 leading-relaxed">
                Securely upload your MRI, CT scans, blood test reports, and current doctor notes to our encrypted patient vault.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200 space-y-3 relative">
              <div className="w-8 h-8 rounded-full bg-[#2f7b62] text-white font-extrabold flex items-center justify-center text-sm">
                2
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Specialist Board Analysis</h3>
              <p className="text-gray-600 leading-relaxed">
                A senior Indian department head and multidisciplinary tumor or cardiac board reviews your case details.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200 space-y-3 relative">
              <div className="w-8 h-8 rounded-full bg-[#2f7b62] text-white font-extrabold flex items-center justify-center text-sm">
                3
              </div>
              <h3 className="font-extrabold text-sm text-[#0f1b2d]">Official Signed Report in 48h</h3>
              <p className="text-gray-600 leading-relaxed">
                Receive an official written clinical summary detailing surgical necessity, alternative protocols, and hospital quotes.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Specialist Selector */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2f7b62]">
                Verified Department Chiefs
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f1b2d] tracking-tight">
                Select a Specialist for Your Review
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                All specialists hold 15+ years surgical tenure with JCI accredited hospital affiliations.
              </p>
            </div>

            {/* Specialty Pills */}
            <div className="flex flex-wrap gap-1.5">
              {specialties.map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSpecialtyFilter(spec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    specialtyFilter === spec
                      ? 'bg-[#2f7b62] text-white shadow-xs'
                      : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDoctors.slice(0, 9).map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <SafeImage
                      src={doc.image_url || DEFAULT_DOC_IMG}
                      fallbackSrc={DEFAULT_DOC_IMG}
                      alt={doc.full_name}
                      className="w-16 h-16 rounded-2xl object-cover border border-emerald-100 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-[#2f7b62] px-2 py-0.5 rounded-md border border-emerald-100">
                        {doc.specialty}
                      </span>
                      <h3 className="font-extrabold text-sm text-gray-900 mt-1 truncate">
                        Dr. {doc.full_name}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate">
                        {doc.years_of_experience || 20}+ Yrs · {doc.qualifications}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-gray-600 mt-0.5">
                        <Building2 className="w-3 h-3 text-[#2f7b62]" />
                        <span className="truncate">{doc.hospital_affiliation_name || 'Accredited Hospital'}</span>
                      </div>
                    </div>
                  </div>

                  {doc.areas_of_expertise && doc.areas_of_expertise.length > 0 && (
                    <div className="flex flex-wrap gap-1 text-[10px] text-gray-600 pt-1">
                      {doc.areas_of_expertise.slice(0, 3).map((exp, i) => (
                        <span key={i} className="bg-gray-100 px-2 py-0.5 rounded-md">
                          {exp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-gray-400 block font-medium">Second Opinion Fee</span>
                    <PriceDisplay amountUsd={119} size="sm" className="font-black text-[#2f7b62]" />
                  </div>

                  <button
                    type="button"
                    onClick={() => openBooking(doc)}
                    className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1 transition shadow"
                  >
                    <span>Get Opinion</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Indian Medical Council Compliance Notice */}
        <section className="bg-gray-100/70 border border-gray-200 rounded-2xl p-5 text-xs text-gray-500 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-gray-700">
            <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
            <span>Ethical Compliance & Regulatory Disclaimer (IMC Regulations 2002)</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Written second opinions facilitated by MedBridge India are rendered strictly as independent clinical reviews by registered medical practitioners licensed by the National Medical Commission (NMC). An advisory opinion does not establish a formal doctor-patient hospital admission relationship until physical clinical examination in person.
          </p>
        </section>
      </div>

      {/* Interactive Booking Modal */}
      <ConsultBookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        consultType="written_opinion"
        doctor={selectedDoctor}
        availableDoctors={doctors}
      />
    </div>
  );
}
