import { supabaseAdmin } from "@/lib/supabase/admin";
import { CostComparisonClient } from "./cost-comparison-client";

export const dynamic = "force-dynamic";

export default async function CostComparisonPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialProcedure =
    typeof resolvedParams.procedure === "string"
      ? resolvedParams.procedure
      : "cabg";
  const initialDestination =
    typeof resolvedParams.destination === "string"
      ? resolvedParams.destination
      : "usa";

  // Fetch top accredited hospitals for quote generation
  const { data: hospitals } = await supabaseAdmin
    .from("hospitals")
    .select("id, name, city, accreditations, image_url, public_rating")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("public_rating", { ascending: false })
    .limit(12);

  const { data: costs } = await supabaseAdmin
    .from("cost_estimates")
    .select("*,hospital:hospitals!inner(*)")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("hospital.compliance", "BLOCKED")
    .eq("hospital.is_active", true)
    .is("hospital.deleted_at", null)
    .neq("hospital.verification", "Disputed");
  return (
    <div className="container-custom py-12">
      <CostComparisonClient
        hospitals={hospitals || []}
        costs={costs || []}
        initialProcedureKey={initialProcedure}
        initialDestinationKey={initialDestination}
      />
    </div>
  );
}
