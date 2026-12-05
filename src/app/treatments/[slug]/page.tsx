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
      <TreatmentsClient initialCosts={costs} procedureName={name} />
    </div>
  );
}
