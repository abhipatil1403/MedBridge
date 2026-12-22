import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { getConditionBySlug } from "@/lib/condition-directory";
import { hospitalProcedure } from "@/lib/catalogue-integrity";
import { matchesTreatment } from "@/lib/care-matching";
import { extractGuideSources, guideFreshnessLabel } from "@/lib/operations-metrics";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getConditionBySlug(slug);
  return {
    title: entry
      ? `${entry.name} | MedBridge India`
      : "Condition pathway | MedBridge India",
  };
}

export default async function ConditionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const condition = getConditionBySlug(slug);
  if (!condition) notFound();

  const keywords = [
    ...condition.specialties,
    ...condition.synonyms,
    ...condition.relatedTreatments.map((t) => t.query),
  ].map((s) => s.toLowerCase());

  const [doctorsResult, hospitalsResult, guidesResult] = await Promise.all([
    db
      .from("doctors")
      .select("id,slug,full_name,specialty,sub_specialty,city,primary_hospital_id,hospital_affiliation_name")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .limit(300),
    db
      .from("hospitals")
      .select("id,slug,name,city,accreditations,summary,cost_estimates(treatment_name,min_cost_usd,compliance,specialty_name)")
      .eq("cost_estimates.is_active",true)
      .is("cost_estimates.deleted_at",null)
      .neq("cost_estimates.compliance","BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .limit(200),
    db
      .from("mb_work")
      .select("id,label,note,decided_at")
      .eq("kind", "guide")
      .eq("state", "approved")
      .order("label"),
  ]);

  const matchRow = (fields: unknown[]) =>
    keywords.some((kw) => kw.length >= 3 && matchesTreatment(kw, fields));

  const allDoctors = doctorsResult.error ? [] : doctorsResult.data || [];
  const specialists = allDoctors
    .filter((d) => matchRow([d.specialty, d.sub_specialty, d.full_name]))
    .slice(0, 8);

  const matchedHospitalIds = new Set(
    allDoctors
      .filter((d) => matchRow([d.specialty, d.sub_specialty]))
      .map((d) => d.primary_hospital_id)
      .filter(Boolean),
  );
  const hospitals = (hospitalsResult.error ? [] : hospitalsResult.data || [])
    .map(h=>({...h,procedures:[...new Set((h.cost_estimates||[]).filter(hospitalProcedure).filter(p=>matchRow([p.treatment_name,p.specialty_name])).map(p=>p.treatment_name))]}))
    .filter((h) => h.procedures.length>0 || matchedHospitalIds.has(h.id) || matchRow([h.name, h.summary]))
    .sort((a,b)=>b.procedures.length-a.procedures.length)
    .slice(0, 8);

  const guides = (guidesResult.error ? [] : guidesResult.data || []).filter(
    (g) => matchRow([g.label, g.note]),
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="editorial-page">
      <div className="mx-auto max-w-[1120px] space-y-8">
        <Link href="/conditions" className="text-sm text-[#475569] hover:underline">
          <UiCopy value="← All conditions"/>
        </Link>

        <header className="space-y-3">
          <p className="editorial-eyebrow">{condition.category}</p>
          <PageHeading className="editorial-title">{condition.name}</PageHeading>
          <p className="max-w-3xl text-base leading-7 text-[#475569]">
            {condition.summary}
          </p>
          <p className="rounded-2xl border border-slate-200 bg-[#FAFAF9] p-4 text-xs text-[#475569]">
            {condition.disclaimer}
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              Related specialties &amp; treatments
            </h2>
            <div className="flex flex-wrap gap-2">
              {condition.specialties.map((spec) => (
                <Link
                  key={spec}
                  href={`/doctors?search=${encodeURIComponent(spec)}`}
                  className="rounded-full border border-slate-200 bg-[#FAFAF9] px-3 py-1 text-xs text-[#0B1F3A] hover:border-[#0B5C4C]"
                >
                  {spec}
                </Link>
              ))}
            </div>
            <ul className="space-y-2 pt-2 text-sm">
              {condition.relatedTreatments.map((t) => (
                <li key={t.label}>
                  <Link
                    href={`/treatments?search=${encodeURIComponent(t.query)}`}
                    className="partner-text-link"
                  >
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              <UiCopy value="Typical documents for hospital review"/>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#475569]">
              {condition.typicalDocuments.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
            <p className="pt-1 text-xs text-[#475569]">
              <UiCopy value="Upload reports only in your private account vault after signing in."/>
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {condition.supportPaths.map((p) => (
                <Link key={p.href} href={p.href} className="editorial-button-outline text-xs">
                  {p.label}
                </Link>
              ))}
            </div>
          </section>
        </div>

        {!!guides.length && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              <UiCopy value="Peer-reviewed condition guides"/>
            </h2>
            {guides.map((g) => {
              const sources = extractGuideSources(g.note);
              const freshness = guideFreshnessLabel(g.decided_at, today);
              return (
                <details key={g.id} className="border-t pt-3 space-y-2">
                  <summary className="cursor-pointer font-medium text-[#0B1F3A]">
                    {g.label}
                    {freshness.stale && (
                      <span className="ml-2 inline-flex rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-900">
                        <UiCopy value="Due for review"/>
                      </span>
                    )}
                  </summary>
                  <p className="whitespace-pre-wrap break-words text-sm text-[#475569]">
                    {g.note}
                  </p>
                  {freshness.date && (
                    <p className="text-xs text-[#475569]"><UiCopy value="Reviewed"/> {freshness.date}</p>
                  )}
                  {!!sources.length && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {sources.map((src, idx) => (
                        <a
                          key={src}
                          className="partner-text-link"
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <UiCopy value="Source reference"/> {idx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                </details>
              );
            })}
          </section>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              <UiCopy value="Matching published hospitals"/>
            </h2>
            <Link
              href={`/hospitals?search=${encodeURIComponent(condition.specialties[0])}`}
              className="partner-text-link text-sm"
            >
              <UiCopy value="Browse full hospital directory"/>
            </Link>
          </div>
          {!hospitals.length ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-[#475569]">
              <UiCopy value="No published hospital specialty tags matched directly yet. Use the full directory or request coordinator assistance."/>
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {hospitals.map((h) => (
                <article key={h.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                  <p className="text-xs text-[#0B5C4C]">{h.city || "India"}</p>
                  <h3 className="font-medium text-[#0B1F3A]">
                    <Link href={`/hospital/${h.slug}`} className="hover:underline">
                      {h.name}
                    </Link>
                  </h3>
                  <p className="text-xs text-[#475569]">
                    {(h.accreditations || []).join(" · ") || "Accreditation not listed"}
                  </p>
                  {h.procedures.length>0&&<details className="pt-2 text-sm">
                    <summary className="cursor-pointer text-[#0B5C4C]"><UiCopy value="Catalogue matches ("/>{h.procedures.length})</summary>
                    <ul className="list-disc ps-4">{h.procedures.map(name=><li key={name}>{name}</li>)}</ul>
                    <Link className="underline" href={`/hospital/${h.slug}`}><UiCopy value="Review estimates with hospital"/></Link>
                    <p className="text-xs"><UiCopy value="Confirm current availability with the hospital."/></p>
                  </details>}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              <UiCopy value="Matching published specialists"/>
            </h2>
            <Link
              href={`/doctors?search=${encodeURIComponent(condition.specialties[0])}`}
              className="partner-text-link text-sm"
            >
              <UiCopy value="Browse full specialist directory"/>
            </Link>
          </div>
          {!specialists.length ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-[#475569]">
              <UiCopy value="No published specialist profiles matched directly yet. Check the full directory or request a second opinion."/>
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {specialists.map((d) => (
                <article key={d.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                  <p className="text-xs text-[#0B5C4C]">{d.specialty}</p>
                  <h3 className="font-medium text-[#0B1F3A]">
                    <Link href={`/doctors/${d.slug}`} className="hover:underline">
                      {d.full_name}
                    </Link>
                  </h3>
                  <p className="text-xs text-[#475569]">
                    {[d.hospital_affiliation_name, d.city].filter(Boolean).join(" · ")}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
