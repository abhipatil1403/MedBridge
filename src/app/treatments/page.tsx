import { supabaseAdmin } from "@/lib/supabase/admin";
import { TreatmentsClient } from "./treatments-client";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { data, error } = await supabaseAdmin
    .from("cost_estimates")
    .select("*,hospital:hospitals!inner(*)")
    .neq("compliance", "BLOCKED")
    .neq("hospital.compliance", "BLOCKED")
    .neq("hospital.verification", "Disputed")
    .order("min_cost_usd");
  if (error) throw new Error("Treatment catalog unavailable");
  return (
    <div className="editorial-page">
      <header className="mb-10 max-w-3xl">
        <p className="editorial-eyebrow">Treatments & pricing</p>
        <h1 className="editorial-title">
          Know your options.
          <br />
          Understand the cost.
        </h1>
        <p className="mt-5 text-slate-500">
          Compare hospital estimates, inclusions and inpatient stays.
        </p>
      </header>
      <TreatmentsClient initialCosts={data || []} />
    </div>
  );
}
