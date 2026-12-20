import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPublicTreatments } from "@/lib/public-catalogue";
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
      </header>
      {!!guides.data?.length&&<section className="mb-6 rounded-2xl border p-5 space-y-4">
       <h2 className="text-xl">Condition guides reviewed by a second doctor</h2>
       {guides.data.map(g=><details key={g.id}>
        <summary className="cursor-pointer">{g.label}</summary>
        <p className="whitespace-pre-wrap break-words">{g.note}</p>
        <p>Reviewed {g.decided_at.slice(0,10)}</p>
        <a className="partner-text-link" href={"/doctors?search="+encodeURIComponent(g.label)}>Search specialists</a>
       </details>)}
      </section>}
      <TreatmentsClient
        initialCosts={data || []}
        directory={directory.data || []}
      />
    </div>
  );
}
