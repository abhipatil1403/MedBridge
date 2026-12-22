"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";

import { TranslatedText } from "@/components/translated-text";
import { useState } from "react";
import Link from "@/components/workspace-link";
import type { Hospital, Doctor, CostEstimate } from "@/types/database";
import { SmartMedicalImage } from "./smart-image";
import { PriceDisplay } from "./price-display";
import { SpecialistRow } from "./public-cards";
import { HomeCardActions } from "./home-card-actions";
import { ConsultBookingModal } from "./consult-booking-modal";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function QuoteButton({
  hospital,
  doctor,
  procedure,
  children = "Request itemized quote",
}: {
  hospital?: Hospital;
  doctor?: Doctor;
  procedure?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      className="editorial-button"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("open_quote_modal", {
            detail: {
              hospitalId: hospital?.id,
              hospitalName: hospital?.name,
              doctorId: doctor?.id,
              doctorName: doctor?.full_name,
              specialty: doctor?.specialty,
              procedure,
            },
          }),
        )
      }
    >
      {children}
    </button>
  );
}
export function PackageRows({
  costs,
  hospital,
}: {
  costs: CostEstimate[];
  hospital?: Hospital;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  return (
    <div className="divide-y divide-slate-200/70">
      {costs.map((c) => (
        <section key={c.id} className="group py-5">
          <header className="flex  list-none flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-medium text-[#0B1F3A]">
                {c.treatment_name}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {c.specialty_name}
                {c.hospital_stay_days != null &&
                  " · " + c.hospital_stay_days + " inpatient days"}
                {!hospital && c.hospital && " · " + c.hospital.name}
              </p>
            </div>
            <div className="flex items-center gap-5">
              <span className="text-right">
                <PriceDisplay amountUsd={c.min_cost_usd} size="sm" />
                {c.max_cost_usd > c.min_cost_usd && (
                  <span className="block text-xs text-slate-500">
                    <TranslatedText text={"to"} />
                    <PriceDisplay amountUsd={c.max_cost_usd} size="sm" />
                  </span>
                )}
              </span>
            </div>
          </header>
          <div className="mt-6 grid gap-6 border-t border-slate-200/70 pt-5 sm:grid-cols-2">
            <div>
              <h4 className="text-sm font-medium">
                <TranslatedText text={"Inclusions"} />
              </h4>
              <ul className="mt-2 space-y-1 text-sm text-slate-500">
                {(c.inclusions?.length
                  ? c.inclusions
                  : ["Request an itemized hospital quote"]
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-medium">
                <TranslatedText text={"Exclusions"} />
              </h4>
              <ul className="mt-2 space-y-1 text-sm text-slate-500">
                {(c.exclusions?.length
                  ? c.exclusions
                  : ["Confirm with the provider"]
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-slate-500">
              {c.is_estimate ? uiLabel("Catalog estimate") : uiLabel("Published package")}
              <TranslatedText
                text={". Final treatment and price follow clinical review."}
              />
            </p>
            <div className="sm:text-right">
              <QuoteButton
                hospital={hospital || c.hospital}
                procedure={c.treatment_name}
              >
                <TranslatedText text={"Get custom hospital quote →"} />
              </QuoteButton>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
export function HospitalDetail({
  hospital: h,
  doctors,
  costs,
}: {
  hospital: Hospital;
  doctors: Doctor[];
  costs: CostEstimate[];
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [tab, setTab] = useState("packages");
  useRealtimeSync(["hospitals", "doctors", "cost_estimates"]);
  return (
    <div className="editorial-page">
      <nav aria-label={uiLabel("Breadcrumb")} className="mb-8 text-sm text-slate-500">
        <Link href="/hospitals">
          <TranslatedText text={"Hospitals"} />
        </Link>{" "}
        / {h.city}
      </nav>
      <header className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="editorial-eyebrow">
            {h.city}, {h.country || "India"}
          </p>
          <PageHeading className="editorial-title">{h.name}</PageHeading>
          <p className="mt-5 max-w-xl leading-relaxed text-slate-500">
            {h.summary}
          </p>
          <p className="mt-6 text-sm text-[#0B5C4C]">
            {h.accreditations?.join(" · ") || "Accreditation not listed"}
            {h.bed_count != null && " · " + h.bed_count + " beds"}
          </p>
          <HomeCardActions
            id={h.id}
            type="hospital"
            name={h.name}
            imageUrl={h.image_url}
            city={h.city}
            accreditations={h.accreditations}
            compact
          />
        </div>
        <SmartMedicalImage
          src={h.image_url}
          alt={h.name}
          entityType="hospital"
          aspectRatio="16/10"
          wrapperClassName="rounded-2xl"
          priority
        />
      </header>
      <div className="mt-14 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section>
          <div
            role="tablist"
            aria-label={uiLabel("Hospital details")}
            className="flex gap-6 overflow-x-auto border-b border-slate-200/80"
          >
            {[
              ["packages", "Packages & Pricing"],
              ["specialists", "Specialists"],
              ["facilities", "Accreditations & Facilities"],
            ].map(([id, label]) => (
              <button
                key={id}
                role="tab"
                id={"tab-" + id}
                aria-selected={tab === id}
                aria-controls={"panel-" + id}
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={(e) => {
                  const ids = ["packages", "specialists", "facilities"];
                  if (
                    ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
                  ) {
                    e.preventDefault();
                    const next =
                      e.key === "Home"
                        ? ids[0]
                        : e.key === "End"
                          ? ids[2]
                          : ids[
                              (ids.indexOf(tab) +
                                (e.key === "ArrowRight" ? 1 : 2)) %
                                3
                            ];
                    setTab(next);
                    document.getElementById("tab-" + next)?.focus();
                  }
                }}
                className={
                  "shrink-0 border-b px-0 py-4 text-sm " +
                  (tab === id
                    ? "border-[#0B5C4C] text-[#0B5C4C]"
                    : "border-transparent text-slate-500")
                }
              >
                {label}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id={"panel-" + tab}
            aria-labelledby={"tab-" + tab}
            className="py-5"
          >
            {tab === "packages" ? (
              costs.length ? (
                <PackageRows costs={costs} hospital={h} />
              ) : (
                <p className="py-8 text-slate-500">
                  <TranslatedText
                    text={
                      "Request an itemized quote for current package pricing."
                    }
                  />
                </p>
              )
            ) : tab === "specialists" ? (
              doctors.length ? (
                doctors.map((d) => <SpecialistRow key={d.id} doctor={d} />)
              ) : (
                <p className="py-8 text-slate-500">
                  <TranslatedText
                    text={
                      "Ask the hospital to recommend a specialist for your case."
                    }
                  />
                </p>
              )
            ) : (
              <dl className="divide-y divide-slate-200/70">
                {[
                  [
                    "Accreditations",
                    h.accreditations?.join(" · ") || "Not listed",
                  ],
                  [
                    "Capacity",
                    h.bed_count != null ? h.bed_count + " beds" : "Not listed",
                  ],
                  [
                    "International patient department",
                    h.has_intl_patient_dept
                      ? "Available"
                      : "Confirm with hospital",
                  ],
                  ["Listed procedures", h.procedures_count ?? "Not listed"],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between gap-5 py-5 text-sm"
                  >
                    <dt className="text-slate-500">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
        <aside className="border-t border-slate-200/80 pt-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-medium">
            <TranslatedText text={"Your treatment, itemized."} />
          </h2>
          <p className="my-4 text-sm leading-relaxed text-slate-500">
            <TranslatedText
              text={
                "Share your reports for a hospital-reviewed plan, inclusions and next steps."
              }
            />
          </p>
          <QuoteButton hospital={h} />
          <Link
            href="/patient/cases"
            className="mt-5 block text-sm text-slate-500 underline"
          >
            <TranslatedText text={"Track an existing request"} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
export function DoctorDetail({ doctor: d }: { doctor: Doctor }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [booking, setBooking] = useState(false);
  useRealtimeSync(["doctors", "hospitals"]);
  return (
    <div className="editorial-page">
      <nav className="mb-10 text-sm text-slate-500" aria-label={uiLabel("Breadcrumb")}>
        <Link href="/doctors">
          <TranslatedText text={"Specialists"} />
        </Link>{" "}
        / {d.specialty}
      </nav>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section>
          <header className="flex items-start gap-6">
            <SmartMedicalImage
              src={d.image_url}
              alt={d.full_name}
              entityType="doctor"
              wrapperClassName="h-24 w-24 shrink-0 rounded-full"
            />
            <div>
              <p className="editorial-eyebrow">{d.specialty}</p>
              <PageHeading className="editorial-title">
                {d.full_name}
              </PageHeading>
              <p className="mt-3 text-slate-500">{d.qualifications}</p>
              <p className="mt-2 text-sm text-slate-500">
                {d.hospital_affiliation_name}
                {d.city && " · " + d.city}
              </p>
              <HomeCardActions
                id={d.id}
                type="doctor"
                name={d.full_name}
                city={d.city}
                imageUrl={d.image_url}
                specialty={d.specialty}
                compact
              />
            </div>
          </header>
          {d.professional_summary && (
            <p className="mt-8 text-slate-600 leading-relaxed whitespace-pre-wrap">
              {d.professional_summary}
            </p>
          )}
          <dl className="mt-12 divide-y divide-slate-200/70 border-y border-slate-200/70">
            {[
              [
                "Clinical experience",
                d.years_of_experience != null
                  ? d.years_of_experience + " years"
                  : "Not listed",
              ],
              [
                "Languages",
                d.languages_spoken?.join(" · ") || "Confirm with provider",
              ],
              [
                "Areas of expertise",
                d.areas_of_expertise?.join(" · ") ||
                  d.sub_specialty ||
                  d.specialty,
              ],
            ].map(([k, v]) => (
              <div
                key={k}
                className="grid gap-3 py-6 text-sm sm:grid-cols-[180px_1fr]"
              >
                <dt className="text-slate-500">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {d.hospital && (
            <Link
              href={"/hospitals/" + d.hospital.slug}
              className="mt-8 inline-block text-[#0B5C4C]"
            >
              <TranslatedText text={"Explore"} />
              {d.hospital.name} <ActionArrow />
            </Link>
          )}
        </section>
        <aside className="self-start border-t border-slate-200/80 pt-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-medium">
            <TranslatedText text={"Start with a conversation."} />
          </h2>
          <div className="my-5 text-sm text-slate-500">
            <TranslatedText text={"Video consultation"} />{" "}
            <div className="mt-2">
              {d.teleconsult_fee_usd != null ? (
                <PriceDisplay amountUsd={d.teleconsult_fee_usd} />
              ) : (
                "Fee confirmed by provider"
              )}
            </div>
          </div>
          <button onClick={() => setBooking(true)} className="editorial-button">
            <TranslatedText text={"Book video consult →"} />
          </button>
          <p className="my-4 text-xs leading-relaxed text-slate-500">
            <TranslatedText
              text={
                "Choose a preferred time. Your appointment is confirmed by the care team."
              }
            />
          </p>
          <QuoteButton doctor={d}>
            <TranslatedText text={"Request treatment quote"} />
          </QuoteButton>
        </aside>
      </div>
      <ConsultBookingModal
        isOpen={booking}
        onClose={() => setBooking(false)}
        consultType="video"
        doctor={d}
      />
    </div>
  );
}
