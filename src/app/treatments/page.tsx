import {UiCopy} from "@/components/ui-copy";
import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPublicTreatments } from "@/lib/public-catalogue";
import { extractGuideSources, guideFreshnessLabel } from "@/lib/operations-metrics";
import { TreatmentsClient } from "./treatments-client";
export const dynamic = "force-dynamic";
export default async function Page() {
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
  if (error) throw new Error("Treatment catalog unavailable");
  const guides=await supabaseAdmin.from("mb_work").select("id,label,note,decided_at").eq("kind","guide").eq("state","approved").order("label");
  const approvedGuides=guides.error?[]:(guides.data||[]);
  const today=new Date().toISOString().slice(0,10);
  const directory = await getPublicTreatments();
  if (directory.error) throw Error("Treatment directory unavailable");
  return (
    <div className="editorial-page">
      <header className="public-page-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Treatments & pricing"} />
        </p>
        <PageHeading className="editorial-title">
          <TranslatedText text={"Explore treatments"} />
        </PageHeading>
        <p className="mt-5 text-slate-500">
          <TranslatedText
            text={
              "Find a procedure, explore hospital options and request an itemised estimate."
            }
          />
        </p>
        <p className="mt-3 text-sm">
          <a className="partner-text-link" href="/conditions">
            <TranslatedText text="Explore care by condition" />
          </a>
        </p>
      </header>
      {!!approvedGuides.length&&<section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
       <div className="space-y-1">
         <h2 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Condition guides reviewed by a second doctor"/></h2>
         <p className="text-xs text-[#475569]"><UiCopy value="Educational summaries only. Clinical suitability is confirmed by a qualified specialist."/></p>
       </div>
       {approvedGuides.map(g=>{
         const sources=extractGuideSources(g.note);
         const freshness=guideFreshnessLabel(g.decided_at,today);
         return <details key={g.id} className="border-t pt-3 space-y-2">
          <summary className="cursor-pointer font-medium text-[#0B1F3A]">
            {g.label}{freshness.stale&&<span className="ml-2 inline-flex rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-900"><UiCopy value="Due for review"/></span>}
          </summary>
          <p className="whitespace-pre-wrap break-words text-sm text-[#475569]">{g.note}</p>
          {freshness.date&&<p className="text-xs text-[#475569]"><UiCopy value="Reviewed"/> {freshness.date}</p>}
          {!!sources.length&&<div className="flex flex-wrap gap-3 text-xs">
            {sources.map((src,idx)=><a key={src} className="partner-text-link" href={src} target="_blank" rel="noopener noreferrer"><UiCopy value="Source reference"/> {idx+1}</a>)}
          </div>}
          <div className="flex flex-wrap gap-4 text-sm">
            <a className="partner-text-link" href={"/doctors?search="+encodeURIComponent(g.label)}><UiCopy value="Search specialists"/></a>
            <a className="partner-text-link" href={"/hospitals?search="+encodeURIComponent(g.label)}><UiCopy value="Search hospitals"/></a>
          </div>
         </details>;
       })}
      </section>}
      <TreatmentsClient
        initialCosts={data || []}
        directory={directory.data || []}
      />
    </div>
  );
}
