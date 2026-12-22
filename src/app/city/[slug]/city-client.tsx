"use client";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";

import React, { useState } from "react";
import Link from "@/components/workspace-link";
import {
  Building2,
  User,
  MessageSquare as Star,
  MapPin,
  Plane,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Plus as Sparkles,
  ArrowRight,
  PhoneCall,
  DollarSign,
  HeartHandshake,
} from "@/components/ui-icons";
import { ProviderRating } from "@/components/provider-rating";
import { CityData } from "@/lib/city-data";
import { PriceDisplay } from "@/components/price-display";
import { SafeImage } from "@/components/safe-image";
import { QuoteModal } from "@/components/quote-modal";
import { slugifyTreatment } from "@/lib/treatment-benchmarks";

export function CityClient({
  city,
  hospitals,
  doctors,
  packages,
}: {
  city: CityData;
  hospitals: any[];
  doctors: any[];
  packages: any[];
}) {
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const openQuoteWithHospital = (hosp: any) => {
    setSelectedHospital({ id: hosp.id, name: hosp.name });
    setQuoteModalOpen(true);
  };

  return (
    <>
      <div className="space-y-10">
        {/* 1. All Accredited Hospitals in City */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
                <UiCopy value="Quality Benchmarks"/>
              </span>
              <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A] tracking-tight">
                <UiCopy value="Accredited Hospitals in"/> {city.shortName} ({hospitals.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              JCI & NABH Certified Tertiary Care Institutes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {hospitals.map((hosp) => (
              <div
                key={hosp.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-sm transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full bg-gray-100">
                    <SafeImage
                      src={hosp.image_url}
                      fallbackSrc="https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&q=80&w=600"
                      alt={hosp.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                      <span className="bg-[#0B5C4C] text-xs font-medium px-2.5 py-0.5 rounded-full shadow">
                        {hosp.city}<UiCopy value=", India"/>
                      </span>
                      <div className="max-w-[70%] rounded-xl bg-white/95 px-3 py-2 text-[#0B5C4C]">
                        <ProviderRating provider={hosp} />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <h3 className="font-medium text-base text-slate-900 line-clamp-1">
                      {hosp.name}
                    </h3>

                    <div className="flex flex-wrap gap-1">
                      {hosp.accreditations?.map((accr: string, i: number) => (
                        <span
                          key={i}
                          className="bg-emerald-50 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-md border border-emerald-200"
                        >
                          {accr}
                        </span>
                      ))}
                      {hosp.bed_count && (
                        <span className="bg-gray-100 text-slate-700 text-xs font-medium px-2 py-0.5 rounded-md">
                          {hosp.bed_count} <UiCopy value="Beds"/>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {hosp.summary ||
                        `${hosp.name} is a premier JCI and NABH accredited tertiary care hospital in ${hosp.city}, delivering comprehensive international patient coordination.`}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-200/80 mt-2 flex items-center gap-2">
                  <Link
                    href={`/hospital/${hosp.slug}`}
                    className="flex-1 text-center py-2 bg-slate-50 hover:bg-gray-100 text-slate-800 rounded-xl text-xs font-medium border border-slate-200/80 transition"
                  >
                    <UiCopy value="View Details"/>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openQuoteWithHospital(hosp)}
                    className="flex-1 py-2 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white rounded-xl text-xs font-medium transition shadow-xs cursor-pointer"
                  >
                    <UiCopy value="Get Free Quote"/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Top Specialists in City */}
        {doctors && doctors.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
                  <UiCopy value="Surgical Leadership"/>
                </span>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A] tracking-tight">
                  <UiCopy value="Top Medical Specialists in"/> {city.shortName}
                </h2>
              </div>
              <Link
                href={`/doctors?city=${encodeURIComponent(city.dbCityFilter)}`}
                className="text-xs font-medium text-[#0B5C4C] hover:underline"
              >
                <UiCopy value="View All Specialists in"/> {city.shortName} <ActionArrow />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {doctors.slice(0, 8).map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-sm transition flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <SafeImage
                        src={doc.image_url}
                        fallbackSrc="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300"
                        alt={doc.full_name}
                        className="w-14 h-14 rounded-xl object-cover border border-emerald-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs bg-[#f0fdfa] text-[#0B5C4C] font-medium px-2 py-0.5 rounded border border-[#0B5C4C]/20">
                          {doc.specialty}
                        </span>
                        <h4 className="font-medium text-sm text-slate-900 line-clamp-1 mt-1">
                          {doc.full_name}
                        </h4>
                        <div className="text-xs text-slate-500 font-medium">
                          {doc.years_of_experience || 20}<UiCopy value="+ Yrs Experience"/>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1">
                      <div className="font-semibold text-slate-800 line-clamp-1">
                        {doc.hospital_affiliation_name || "Accredited Center"}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1">
                        {doc.qualifications}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/80">
                      <span className="text-slate-500"><UiCopy value="Video Consult:"/></span>
                      <PriceDisplay
                        amountUsd={doc.teleconsult_fee_usd || 35}
                        size="sm"
                        className="text-[#0B5C4C]"
                      />
                    </div>
                  </div>

                  <Link
                    href={`/doctor/${doc.slug}`}
                    className="w-full py-2 bg-slate-50 hover:bg-[#0B5C4C] hover:text-white text-slate-800 rounded-xl text-center text-xs font-medium transition border border-slate-200/80 block"
                  >
                    <UiCopy value="View Doctor Profile"/>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Popular Treatment Packages in City */}
        {packages && packages.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[#0B5C4C]">
                  <UiCopy value="Transparent Pricing"/>
                </span>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A] tracking-tight">
                  <UiCopy value="Popular Surgical Packages in"/> {city.shortName}
                </h2>
              </div>
              <Link
                href="/treatments"
                className="text-xs font-medium text-[#0B5C4C] hover:underline"
              >
                <UiCopy value="Browse All 145+ Packages"/> <ActionArrow />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {packages.slice(0, 6).map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#0B5C4C] bg-[#f0fdfa] px-2 py-0.5 rounded border border-[#0B5C4C]/20">
                      {pkg.specialty_name}
                    </span>
                    <h4 className="font-medium text-sm text-slate-900 line-clamp-1">
                      {pkg.treatment_name}
                    </h4>
                    <div className="text-xs text-slate-500 line-clamp-1">
                      {pkg.hospital?.name}
                    </div>

                    <div className="pt-2">
                      <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                        <UiCopy value="Indicative Package"/>
                      </div>
                      <div className="text-base font-medium text-[#0B5C4C]">
                        <PriceDisplay
                          amountUsd={pkg.min_cost_usd}
                          maxAmountUsd={pkg.max_cost_usd}
                          size="md"
                          className="text-[#0B5C4C]"
                        />
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/treatments/${slugifyTreatment(pkg.treatment_name)}`}
                    className="w-full py-2 bg-slate-50 hover:bg-[#0B5C4C] hover:text-white text-slate-800 rounded-xl text-center text-xs font-medium transition border border-slate-200/80 block"
                  >
                    <UiCopy value="View Procedure Breakdown"/> <ActionArrow />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. Plan Treatment in City Banner */}
        <section className="bg-gradient-to-r from-[#0B1F3A] to-[#1a2e4c] rounded-2xl p-6 sm:p-10 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2 max-w-xl text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-medium uppercase tracking-wider bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-800">
              <Sparkles strokeWidth={1.35} className="w-3.5 h-3.5" />
              <span><UiCopy value="Dedicated"/> {city.shortName} <UiCopy value="Care Concierge"/></span>
            </span>
            <h3 className="text-2xl sm:text-3xl font-medium">
              <UiCopy value="Planning Medical Travel to"/> {city.shortName}?
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              <UiCopy value="Our regional care coordinator in"/> {city.shortName} <UiCopy value="will schedule airport tarmac reception, secure official hospital visa invitation letters, and organize hotel transfers."/>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedHospital(null);
                setQuoteModalOpen(true);
              }}
              className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-6 py-3 rounded-2xl font-medium text-xs sm:text-sm transition shadow-sm cursor-pointer flex items-center gap-2"
            >
              <Sparkles strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Get Free Quotes in"/> {city.shortName}</span>
            </button>

            <a
              href={`https://wa.me/911140844500?text=${encodeURIComponent(
                `Hello MedBridge India, I am planning medical treatment in ${city.shortName}. Please connect me with the regional coordinator.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-2xl font-medium text-xs sm:text-sm transition flex items-center gap-2 border border-white/20"
            >
              <PhoneCall
                strokeWidth={1.35}
                className="w-4 h-4 text-emerald-400"
              />
              <span><UiCopy value="WhatsApp Concierge"/></span>
            </a>
          </div>
        </section>
      </div>

      {/* Quote Modal */}
      <QuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        defaultHospitalId={selectedHospital?.id}
        defaultHospitalName={selectedHospital?.name}
      />
    </>
  );
}
