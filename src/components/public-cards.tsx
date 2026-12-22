"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { TranslatedText } from "@/components/translated-text";
import { useState } from "react";
import { Video } from "@/components/ui-icons";
import Link from "@/components/workspace-link";
import { Hospital, Doctor, CostEstimate } from "@/types/database";
import { SmartMedicalImage } from "@/components/smart-image";
import { PriceDisplay } from "@/components/price-display";
import { HomeCardActions } from "@/components/home-card-actions";
import { ConsultBookingModal } from "@/components/consult-booking-modal";
import { hospitalProcedure } from "@/lib/catalogue-integrity";
import { ProviderRating } from "./provider-rating";
export type ListedHospital = Hospital & { cost_estimates?: CostEstimate[] };
export function SpecialistCard({ doctor: d }: { doctor: Doctor }) {
  const [booking, setBooking] = useState(false);
  return (
    <article className="specialist-card">
      <div className="specialist-card-person">
        <Link href={"/doctors/" + d.slug} className="shrink-0">
          <SmartMedicalImage
            src={d.image_url}
            alt={d.full_name}
            entityType="doctor"
            aspectRatio="square"
            wrapperClassName="h-20 w-20 rounded-2xl"
          />
        </Link>
        <div className="min-w-0">
          <p className="text-sm text-[#0B5C4C] leading-5">{d.specialty}</p>
          <h3 className="mt-2 text-xl font-semibold leading-snug">
            <Link href={"/doctors/" + d.slug}>{d.full_name}</Link>
          </h3>
        </div>
      </div>
      <ProviderRating provider={d} />
      <p className="mt-5 text-sm leading-6 text-slate-600">
        {d.qualifications || "Qualifications available on profile"}
        {d.years_of_experience != null && (
          <span className="block mt-1">
            {d.years_of_experience}{" "}
            <TranslatedText text={"years of experience"} />
          </span>
        )}
      </p>
      <p className="mt-3 text-sm leading-6 text-slate-500">
        {[d.hospital_affiliation_name, d.city].filter(Boolean).join(" · ")}
      </p>
      {d.consultations_available !== undefined && (
        <p className="mt-3 text-xs leading-5 text-[#0b5c4c]">
          <TranslatedText text={d.consultations_available ? "Consultation requests available" : "Directory listing · care-team introduction"} />
        </p>
      )}
      <div className="specialist-card-footer">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500 mb-1">
              <TranslatedText text={"Video consultation"} />
            </p>
            <div className="text-lg font-medium">
              {d.teleconsult_fee_usd != null ? (
                <PriceDisplay amountUsd={d.teleconsult_fee_usd} size="sm" />
              ) : (
                "Fee on request"
              )}
            </div>
          </div>
          <button
            onClick={() => setBooking(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#0B5C4C] px-4 py-2.5 text-sm font-medium text-white"
          >
            <Video size={16} strokeWidth={1.6} aria-hidden="true" />
            <TranslatedText text={"Book consult"} />
          </button>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <HomeCardActions
            id={d.id}
            type="doctor"
            name={d.full_name}
            slug={d.slug}
            city={d.city}
            specialty={d.specialty}
            imageUrl={d.image_url}
            compact
          />
        </div>
      </div>
      {booking && (
        <ConsultBookingModal
          isOpen
          onClose={() => setBooking(false)}
          consultType="video"
          doctor={d}
        />
      )}
    </article>
  );
}
export function HospitalCard({ hospital: h }: { hospital: ListedHospital }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const estimates = [...(h.cost_estimates || [])]
    .filter(hospitalProcedure)
    .sort((a, b) => a.min_cost_usd - b.min_cost_usd);
  const estimate =
    estimates.find((c) => /cabg|bypass/i.test(c.treatment_name)) ||
    estimates[0];
  const specialties = [...new Set(estimates.map((c) => c.specialty_name))]
    .filter(Boolean)
    .slice(0, 3);
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={"/hospital/" + h.slug} className="relative block">
        <SmartMedicalImage
          src={h.image_url}
          alt={h.name}
          entityType="hospital"
          aspectRatio="16/10"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {!!h.accreditations?.length && (
          <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-[#0B1F3A]">
            {h.accreditations.slice(0, 2).join(" · ")}
          </span>
        )}
      </Link>
      <div className="p-5">
        <h3 className="text-lg font-semibold leading-snug text-[#0B1F3A]">
          <Link href={"/hospital/" + h.slug}>{h.name}</Link>
        </h3>
        <p className="mt-1 text-sm text-slate-500">{h.city}</p>
        <ProviderRating provider={h} />
        <p className="mt-3 min-h-5 text-sm text-slate-500">
          {[h.bed_count ? h.bed_count + " beds" : null, ...specialties]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="mt-5 border-t border-slate-100 pt-4 text-sm text-[#0B5C4C]">
          {estimate ? (
            <>
              <span>
                {/cabg|bypass/i.test(estimate.treatment_name)
                  ? uiLabel("CABG")
                  : estimate.treatment_name}{" "}
                <TranslatedText text={"from"} />{" "}
              </span>
              <PriceDisplay amountUsd={estimate.min_cost_usd} size="sm" />
            </>
          ) : (
            "Request package pricing"
          )}
        </div>
        <HomeCardActions
          id={h.id}
          type="hospital"
          name={h.name}
          slug={h.slug}
          city={h.city}
          accreditations={h.accreditations}
          publicRating={h.public_rating}
          imageUrl={h.image_url}
        />
      </div>
    </article>
  );
}
export function SpecialistRow({ doctor: d }: { doctor: Doctor }) {
  const [booking, setBooking] = useState(false);
  return (
    <>
      <article className="specialist-directory-row">
        <Link href={"/doctor/" + d.slug}>
          <SmartMedicalImage
            src={d.image_url}
            alt={d.full_name}
            entityType="doctor"
            aspectRatio="square"
            wrapperClassName="h-16 w-16 shrink-0 rounded-full"
          />
        </Link>
        <div className="specialist-directory-info">
          <h3 className="text-lg font-semibold text-[#0B1F3A]">
            <Link href={"/doctor/" + d.slug}>{d.full_name}</Link>
          </h3>
          {d.consultations_available !== undefined && (
            <p className="mt-1 text-xs text-[#0b5c4c]">
              <TranslatedText
                text={
                  d.consultations_available
                    ? "Consultation requests available"
                    : "Directory listing · request a care-team introduction"
                }
              />
            </p>
          )}
          <p className="mt-1 text-sm text-slate-600">
            {[
              d.qualifications,
              d.years_of_experience != null
                ? d.years_of_experience + " yrs"
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <ProviderRating provider={d} />
          <p className="mt-1 text-sm text-slate-500">
            {[d.specialty, d.hospital_affiliation_name, d.city]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="specialist-booking-panel">
          <div className="specialist-fee-line">
            <span>
              <TranslatedText text="Video consultation" />
            </span>
            <strong>
              {d.teleconsult_fee_usd != null ? (
                <PriceDisplay amountUsd={d.teleconsult_fee_usd} size="sm" />
              ) : (
                "Fee on request"
              )}
            </strong>
          </div>
          <button
            onClick={() => setBooking(true)}
            className="specialist-book-button"
          >
            <Video size={16} strokeWidth={1.6} aria-hidden="true" />
            <TranslatedText text="Book consult" />
          </button>
          <HomeCardActions
            id={d.id}
            type="doctor"
            name={d.full_name}
            slug={d.slug}
            city={d.city}
            specialty={d.specialty}
            imageUrl={d.image_url}
            compact
            appearance="buttons"
          />
        </div>
      </article>
      {booking && (
        <ConsultBookingModal
          isOpen
          onClose={() => setBooking(false)}
          consultType="video"
          doctor={d}
        />
      )}
    </>
  );
}
