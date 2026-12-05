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
      <TreatmentsClient
        initialCosts={data || []}
        directory={directory.data || []}
      />
    </div>
  );
}
