import {UiCopy} from "@/components/ui-copy";
import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { notFound } from "next/navigation";
import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  getTreatmentBySlug,
  slugifyTreatment,
} from "@/lib/treatment-benchmarks";
import { getPublicTreatments } from "@/lib/public-catalogue";
import { matchesTreatment } from "@/lib/care-matching";
import { extractGuideSources, guideFreshnessLabel } from "@/lib/operations-metrics";
import { TreatmentsClient } from "../treatments-client";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title:
      (getTreatmentBySlug(slug)?.name || slug.replaceAll("-", " ")) +
      " | MedBridge India",
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const directory = await getPublicTreatments();
  if (directory.error) throw Error("Treatment directory unavailable");
  const procedure = directory.data?.find((p) => p.slug === slug);
  if (!procedure) notFound();
  const benchmark = getTreatmentBySlug(slug);
  const { data, error } = await supabaseAdmin
    .from("cost_estimates")
    .select("*,hospital:hospitals!inner(*)")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("hospital.compliance", "BLOCKED")
    .eq("hospital.is_active", true)
    .is("hospital.deleted_at", null)
    .neq("hospital.verification", "Disputed")
    .order("min_cost_usd");
  if (error) throw new Error("Treatment packages unavailable");
  const costs = (data || []).filter(
    (c) =>
      slugifyTreatment(c.treatment_name) === slug ||
      c.treatment_name.toLowerCase() === procedure.name.toLowerCase() ||
      (!!benchmark &&
        benchmark.searchKeywords.some((k) =>
          c.treatment_name.toLowerCase().includes(k.toLowerCase()),
        )),
  );

  const name = procedure.name;
  const guidesResult = await supabaseAdmin
    .from("mb_work")
    .select("id,label,note,decided_at")
    .eq("kind", "guide")
    .eq("state", "approved")
    .order("label");
  const relatedGuides = (guidesResult.error ? [] : guidesResult.data || []).filter(
    (g) =>
      matchesTreatment(name, [g.label, g.note]) ||
      (benchmark &&
        benchmark.searchKeywords.some((k) => matchesTreatment(k, [g.label]))),
  );
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="editorial-page">
      <Link href="/treatments" className="text-sm text-slate-500">
        <TranslatedText text={"← All treatments"} />
      </Link>
      <header className="public-page-heading mt-6">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Treatment planning"} />
        </p>
        <PageHeading className="editorial-title">{name}</PageHeading>
        <p className="mt-5 text-slate-500">
          <TranslatedText
            text={
              "Compare published hospital packages. A specialist confirms the right plan after reviewing your reports."
            }
          />
        </p>
      </header>
      {!!relatedGuides.length && (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-medium text-[#0B1F3A]">
            <TranslatedText text={"Peer-reviewed condition guides"} />
          </h2>
          {relatedGuides.map((g) => {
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
                  <p className="text-xs text-[#475569]">
                    <UiCopy value="Reviewed"/> {freshness.date}
                  </p>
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
      <TreatmentsClient initialCosts={costs} procedureName={name} />
    </div>
  );
}
