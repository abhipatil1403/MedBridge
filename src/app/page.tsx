import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { HeroTriageBar } from "@/components/hero-triage-bar";
import { ProcedureCostComparisonBand } from "@/components/procedure-cost-comparison-band";
import { SmartMedicalImage } from "@/components/smart-image";
import {
  HospitalCard,
  SpecialistCard,
  ListedHospital,
} from "@/components/public-cards";
import { catalogueSuggestions } from "@/lib/hero-search";
import { Doctor } from "@/types/database";
import { RealtimeAutoSync } from "@/components/realtime-auto-sync";
export const dynamic = "force-dynamic";
export default async function HomePage() {
  const [hospitals, doctors, hCount, dCount, pCount, searchCatalogue] =
    await Promise.all([
      supabaseAdmin
        .from("hospitals")
        .select("*, cost_estimates(*)")
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed")
        .order("public_rating", { ascending: false })
        .limit(3),
      supabaseAdmin
        .from("doctors")
        .select("*")
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed")
        .order("years_of_experience", { ascending: false })
        .limit(3),
      supabaseAdmin
        .from("hospitals")
        .select("id", { count: "exact", head: true })
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed"),
      supabaseAdmin
        .from("doctors")
        .select("id", { count: "exact", head: true })
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed"),
      supabaseAdmin
        .from("cost_estimates")
        .select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("cost_estimates")
        .select("treatment_name,specialty_name"),
    ]);
  return (
    <div className="bg-white text-[#0B1F3A]">
      <RealtimeAutoSync tables={["hospitals", "doctors", "cost_estimates"]} />
      <section className="border-b border-slate-200 py-14 lg:py-20">
        <div className="container-custom grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-7">
            <p className="text-sm font-medium tracking-wide text-[#0B5C4C]">
              Care in India. Clarity at every step.
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
              Good care starts
              <br />
              with a clear choice.
            </h1>
            <p className="text-base text-slate-600">
              Compare hospitals, meet your specialist, plan your care.
            </p>
            <HeroTriageBar
              suggestions={catalogueSuggestions(searchCatalogue.data || [])}
            />
            <p className="text-sm leading-7 text-slate-500">
              {hCount.count ?? "—"} JCI/NABH hospitals · {dCount.count ?? "—"}{" "}
              specialists · {pCount.count ?? "—"} packages · 10 currencies
            </p>
          </div>
          <figure className="overflow-hidden rounded-2xl">
            <SmartMedicalImage
              src="/images/hero-care-hub.webp"
              alt="International patient consultation lounge"
              entityType="scene"
              aspectRatio="16/10"
              priority
              loading="eager"
            />
            <figcaption className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-sm leading-6 text-slate-600">
              International patient desk · New Delhi, Gurgaon, Mumbai, Chennai
            </figcaption>
          </figure>
        </div>
      </section>
      <ProcedureCostComparisonBand />
      <section className="py-14 lg:py-20">
        <div className="container-custom">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-sm text-[#0B5C4C]">Find your care team</p>
              <h2 className="text-3xl font-semibold tracking-tight">
                Hospitals, with the details that matter.
              </h2>
            </div>
            <Link
              href="/hospitals"
              className="text-sm font-medium text-[#0B5C4C]"
            >
              Browse hospitals
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {(hospitals.data || []).map((h) => (
              <HospitalCard key={h.id} hospital={h as ListedHospital} />
            ))}
          </div>
        </div>
      </section>
      <section className="border-y border-slate-200 py-14 lg:py-20">
        <div className="container-custom">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-3 text-sm text-[#0B5C4C]">Before you travel</p>
              <h2 className="text-3xl font-semibold tracking-tight">
                Meet the specialist behind your care.
              </h2>
              <p className="mt-4 max-w-xl text-base text-slate-500">
                Find your specialist, explore their experience and arrange a
                conversation before you travel.
              </p>
            </div>
            <Link
              href="/doctors"
              className="rounded-full border border-slate-200 px-5 py-3 text-sm font-medium text-[#0B5C4C]"
            >
              Browse specialists
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {(doctors.data || []).map((d) => (
              <SpecialistCard key={d.id} doctor={d as Doctor} />
            ))}
          </div>
        </div>
      </section>
      <section className="py-14 lg:py-20">
        <div className="container-custom grid items-center gap-10 md:grid-cols-2">
          <SmartMedicalImage
            src="/images/concierge-arrival.webp"
            alt="Arrival and travel coordination"
            entityType="scene"
            aspectRatio="16/10"
            wrapperClassName="rounded-2xl"
          />
          <div>
            <p className="mb-3 text-sm text-[#0B5C4C]">
              From arrival to recovery
            </p>
            <h2 className="text-3xl font-semibold tracking-tight">
              One place for
              <br />
              the whole journey.
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-500">
              Your quotes, medical visa documents and travel plans, with a
              coordinator to keep things moving.
            </p>
            <div className="mt-6 flex gap-6 text-sm font-medium text-[#0B5C4C]">
              <Link href="/medical-visa">Visa checklist</Link>
              <Link href="/book-flights">Flights &amp; stays</Link>
              <Link href="/patient/cases">Case tracker</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="border-t border-slate-200 py-10">
        <ol className="container-custom flex flex-wrap justify-between gap-x-10 gap-y-6">
          {["Upload scans", "Compare quotes", "Medical visa", "Recovery"].map(
            (label, i) => (
              <li key={label} className="flex items-baseline gap-4">
                <span className="text-sm text-slate-400">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-lg font-medium">{label}</span>
              </li>
            ),
          )}
        </ol>
      </section>
    </div>
  );
}
