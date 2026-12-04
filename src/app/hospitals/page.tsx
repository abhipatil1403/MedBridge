import { supabaseAdmin } from "@/lib/supabase/admin";
import { HospitalsDirectoryClient } from "./hospitals-client";
import { hospitalProcedure } from "@/lib/catalogue-integrity";

export const dynamic = "force-dynamic";

export default async function HospitalsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialCity =
    typeof resolvedParams.city === "string" ? resolvedParams.city : "";
  const initialSearch =
    typeof resolvedParams.search === "string"
      ? resolvedParams.search
      : typeof resolvedParams.q === "string"
        ? resolvedParams.q
        : "";

  const { data: hospitals } = await supabaseAdmin
    .from("hospitals")
    .select("*, cost_estimates(*)")
    .neq("cost_estimates.compliance", "BLOCKED")
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .order("public_rating", { ascending: false });

  return (
    <div className="bg-white min-h-screen py-6">
      <div className="container-custom space-y-5">
        <header className="py-8 sm:py-12">
          <p className="mb-3 text-sm text-[#0B5C4C]">Choose your hospital</p>
          <h1 className="text-4xl font-semibold tracking-tight text-[#0B1F3A]">
            Care, in the right place.
          </h1>
          <p className="mt-4 text-base text-slate-500">
            Explore hospitals, accreditations and procedure estimates.
          </p>
        </header>

        <HospitalsDirectoryClient
          initialHospitals={(hospitals || []).map((h) => ({
            ...h,
            cost_estimates: (h.cost_estimates || []).filter(hospitalProcedure),
          }))}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
