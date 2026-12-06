import { annotateProviderReadiness } from "@/lib/provider-readiness";
import { TranslatedText } from "@/components/translated-text";
import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { HeroTriageBar } from "@/components/hero-triage-bar";
import { ProcedureCostComparisonBand } from "@/components/procedure-cost-comparison-band";
import { SmartMedicalImage } from "@/components/smart-image";
import {
  HospitalCard,
  SpecialistCard,
  type ListedHospital,
} from "@/components/public-cards";
import {
  CareJourneyPlans,
  SecondOpinionSection,
  DestinationsSection,
  ProceduresSection,
  CarePromises,
  LandingQuestions,
} from "@/components/landing-sections";
import { RecoveryStories } from "@/components/recovery-stories";
import { LandingInquiryButton } from "@/components/landing-actions";
import { catalogueSuggestions } from "@/lib/hero-search";
import { getPublicTreatments } from "@/lib/public-catalogue";
import type { Doctor } from "@/types/database";
import { RealtimeAutoSync } from "@/components/realtime-auto-sync";
import { FileText, HeartHandshake, Plane as PlaneIcon } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function HomePage() {
  const [hospitals, doctors, hCount, dCount, catalogue, hospitalCities] =
    await Promise.all([
      supabaseAdmin
        .from("hospitals")
        .select("*,cost_estimates(*)")
        .neq("cost_estimates.compliance", "BLOCKED")
        .eq("cost_estimates.is_active", true)
        .is("cost_estimates.deleted_at", null)
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed")
        .order("public_rating", { ascending: false, nullsFirst: false })
        .limit(6),
      supabaseAdmin
        .from("doctors")
        .select("*")
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed")
        .order("years_of_experience", { ascending: false, nullsFirst: false })
        .limit(6),
      supabaseAdmin
        .from("hospitals")
        .select("id", { count: "exact", head: true })
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed"),
      supabaseAdmin
        .from("doctors")
        .select("id", { count: "exact", head: true })
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed"),
      supabaseAdmin
        .from("cost_estimates")
        .select(
          "treatment_name,specialty_name,min_cost_usd,hospital:hospitals!inner(compliance,verification)",
          { count: "exact" },
        )
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("hospital.compliance", "BLOCKED")
        .eq("hospital.is_active", true)
        .is("hospital.deleted_at", null)
        .neq("hospital.verification", "Disputed"),
      supabaseAdmin
        .from("hospitals")
        .select("city")
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed"),
    ]);
  if (
    [hospitals, doctors, hCount, dCount, catalogue, hospitalCities].some(
      (result) => result.error,
    )
  )
    throw new Error("Care options could not be loaded. Please try again.");
  const specialists = (await annotateProviderReadiness(
    doctors.data || [],
  )) as Doctor[];
  const treatments = await getPublicTreatments();
  if (treatments.error) throw Error("Treatment directory unavailable");
  return (
    <div className="landing-page bg-white text-[#0B1F3A]">
      <RealtimeAutoSync tables={["hospitals", "doctors", "cost_estimates"]} />
      <section className="landing-hero">
        <div className="container-custom grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-7">
            <p className="landing-eyebrow">
              <TranslatedText text={"Care in India. Clarity at every step."} />
            </p>
            <h1>
              <TranslatedText text={"Good care starts"} />
              <br />
              <TranslatedText text={"with a clear choice."} />
            </h1>
            <p className="max-w-xl text-base leading-8 text-slate-600">
              <TranslatedText
                text={
                  "Compare hospitals, meet your specialist and plan your care in India. Stay connected to your recovery, for life."
                }
              />
            </p>
            <HeroTriageBar
              suggestions={catalogueSuggestions([
                ...(catalogue.data || []),
                ...(treatments.data || []).map((p) => ({
                  treatment_name: p.name,
                  slug: p.slug,
                })),
                ...specialists.map((d) => ({ specialty_name: d.specialty })),
              ])}
            />
            <div className="flex flex-wrap items-center gap-4">
              <LandingInquiryButton>
                <TranslatedText text={"Start my care plan"} />
              </LandingInquiryButton>
              <Link href="/second-opinion" className="landing-text-link">
                <TranslatedText text={"Get a second opinion"} />
              </Link>
            </div>
            <p className="text-sm leading-7 text-slate-500">
              {hCount.count ?? "—"} <TranslatedText text={"hospitals ·"} />
              {dCount.count ?? "—"} <TranslatedText text={"specialists"} />
              {" · "}
              {catalogue.count ? (
                <>
                  {catalogue.count}{" "}
                  <TranslatedText text="procedure estimates" />
                </>
              ) : (
                <TranslatedText text="Personalised hospital quotes" />
              )}
            </p>
          </div>
          <figure className="landing-hero-figure">
            <SmartMedicalImage
              src="/images/hero-consultation.webp"
              alt="A couple discussing their care plan with a doctor in a sunlit clinic"
              entityType="scene"
              aspectRatio="4/3"
              priority
              loading="eager"
            />
          </figure>
        </div>
      </section>
      <nav className="landing-section-nav" aria-label="Explore care services">
        <div className="container-custom">
          {[
            ["Care plans", "#care-plans"],
            ["Patient journeys", "#patient-stories"],
            ["Second opinion", "#second-opinion"],
            ["Destinations", "#destinations"],
            ["Online consultations", "#online-consultations"],
            ["Procedures", "#procedures"],
            ["Why MedBridge", "#why-medbridge"],
          ].map(([label, href]) => (
            <a href={href} key={href}>
              <TranslatedText text={label || ""} />
            </a>
          ))}
        </div>
      </nav>
      <CareJourneyPlans />
      <RecoveryStories />
      <SecondOpinionSection doctors={specialists} />
      <DestinationsSection hospitalCities={hospitalCities.data || []} />
      <section
        className="landing-section landing-soft-section"
        id="online-consultations"
        aria-labelledby="consult-heading"
      >
        <div className="container-custom">
          <div className="landing-section-heading">
            <div>
              <p className="landing-eyebrow">
                <TranslatedText text={"Online consultations"} />
              </p>
              <h2 id="consult-heading">
                <TranslatedText text={"Meet your specialist."} />
                <br />
                <TranslatedText text={"Before you pack your bags."} />
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-500">
                <TranslatedText
                  text={
                    "Ask questions, share your reports and discuss your options from home. Choose a specialist to request a video appointment."
                  }
                />
              </p>
            </div>
            <Link href="/video-consult" className="landing-button-secondary">
              <TranslatedText text={"View all online consultations"} />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {specialists.map((d) => (
              <SpecialistCard key={d.id} doctor={d} />
            ))}
          </div>
          <div className="landing-consult-note">
            <p>
              <TranslatedText
                text={
                  "Consultation fees are shown per specialist. Your provider confirms the appointment time; submitting a request does not guarantee a slot."
                }
              />
            </p>
          </div>
        </div>
      </section>
      <section
        className="landing-section"
        id="hospital-network"
        aria-labelledby="hospitals-heading"
      >
        <div className="container-custom">
          <div className="landing-section-heading">
            <div>
              <p className="landing-eyebrow">
                <TranslatedText text={"Your hospital options"} />
              </p>
              <h2 id="hospitals-heading">
                <TranslatedText text={"Real hospital details."} />
                <br />
                <TranslatedText text={"A better-informed choice."} />
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-500">
                <TranslatedText text={"Explore"} />
                {hCount.count ?? "our"}{" "}
                <TranslatedText
                  text={
                    "listed hospitals. Compare locations, available accreditation details and procedure estimates, then request a personalised quote."
                  }
                />
              </p>
            </div>
            <Link href="/hospitals" className="landing-button-secondary">
              <TranslatedText text={"Browse all hospitals"} />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {(hospitals.data || []).map((h) => (
              <HospitalCard key={h.id} hospital={h as ListedHospital} />
            ))}
          </div>
        </div>
      </section>
      <ProceduresSection
        costs={catalogue.data || []}
        activeSlugs={(treatments.data || []).map((p) => p.slug)}
      />
      <ProcedureCostComparisonBand />
      <CarePromises />
      <section
        className="landing-section landing-arrival"
        aria-labelledby="arrival-heading"
      >
        <div className="container-custom grid items-center gap-10 md:grid-cols-2">
          <SmartMedicalImage
            src="/images/arrival-care-support.webp"
            alt="An airport coordinator welcoming a couple and helping with their onward transfer"
            entityType="scene"
            aspectRatio="4/3"
            wrapperClassName="rounded-2xl"
          />
          <div>
            <p className="landing-eyebrow">
              <TranslatedText text={"From arrival to recovery"} />
            </p>
            <h2 id="arrival-heading" className="landing-title">
              <TranslatedText text={"A warm welcome."} />
              <br />
              <TranslatedText text={"A familiar place to turn."} />
            </h2>
            <p className="mt-6 text-base leading-8 text-slate-600">
              <TranslatedText
                text={
                  "Your visa documents, arrival details, hospital appointments and recovery questions belong in one place. Your case workspace keeps the journey together, including after you're home."
                }
              />
            </p>
            <ul className="landing-service-list">
              {[
                [PlaneIcon, "Visa and travel planning with your care team"],
                [FileText, "Reports, quotes and messages kept together"],
                [HeartHandshake, "Lifetime access to recovery communication"],
              ].map(([Icon, text]: any) => (
                <li key={text}>
                  <Icon size={19} strokeWidth={1.3} />
                  {text}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-4">
              <LandingInquiryButton>
                <TranslatedText text={"Plan my journey"} />
              </LandingInquiryButton>
              <Link href="/patient/cases" className="landing-button-secondary">
                <TranslatedText text={"Open my case workspace"} />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <LandingQuestions />
      <section className="landing-final-cta">
        <div className="container-custom flex flex-wrap items-center justify-between gap-8">
          <div>
            <p className="landing-eyebrow">
              <TranslatedText text={"Your next step can be a small one."} />
            </p>
            <h2>
              <TranslatedText text={"Tell us what you need."} />
              <br />
              <TranslatedText text={"Let's make a plan."} />
            </h2>
            <p>
              <TranslatedText
                text={"Start with a question or the reports you already have."}
              />
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LandingInquiryButton procedure="Care inquiry and report review">
              <TranslatedText text={"Share reports & start a case"} />
            </LandingInquiryButton>
            <Link href="/second-opinion" className="landing-button-secondary">
              <TranslatedText text={"Request a second opinion"} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
