import { notFound } from "next/navigation";
import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  getTreatmentBySlug,
  slugifyTreatment,
} from "@/lib/treatment-benchmarks";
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
  const benchmark = getTreatmentBySlug(slug);
  const { data, error } = await supabaseAdmin
    .from("cost_estimates")
    .select("*,hospital:hospitals!inner(*)")
    .neq("compliance", "BLOCKED")
    .neq("hospital.compliance", "BLOCKED")
    .neq("hospital.verification", "Disputed")
    .order("min_cost_usd");
  if (error) throw new Error("Treatment packages unavailable");
  const costs = (data || []).filter(
    (c) =>
      slugifyTreatment(c.treatment_name) === slug ||
      (!!benchmark &&
        benchmark.searchKeywords.some((k) =>
          c.treatment_name.toLowerCase().includes(k.toLowerCase()),
        )),
  );
  if (!costs.length && !benchmark) notFound();
  const name = costs[0]?.treatment_name || benchmark?.name;
  return (
    <div className="editorial-page">
      <Link href="/treatments" className="text-sm text-slate-500">
        ← All treatments
      </Link>
      <header className="mb-10 mt-8 max-w-3xl">
        <p className="editorial-eyebrow">Treatment planning</p>
        <h1 className="editorial-title">{name}</h1>
        <p className="mt-5 text-slate-500">
          Compare published hospital packages. A specialist confirms the right
          plan after reviewing your reports.
        </p>
      </header>
      <TreatmentsClient initialCosts={costs} procedureName={name} />
    </div>
  );
}
