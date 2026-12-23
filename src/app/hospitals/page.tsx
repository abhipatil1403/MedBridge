import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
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

  const {data:locations}=await supabaseAdmin.from("mb_points").select("hospital_id,lat,lon,evidence,reviewed_at");
  const { data: hospitals } = await supabaseAdmin
    .from("hospitals")
    .select("*, cost_estimates(*)")
    .neq("cost_estimates.compliance", "BLOCKED")
    .eq("cost_estimates.is_active", true)
    .is("cost_estimates.deleted_at", null)
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("public_rating", { ascending: false });

  return (
    <div className="editorial-page">
      <div>
        <header className="public-page-heading">
          <p className="editorial-eyebrow">
            <TranslatedText text={"Choose your hospital"} />
          </p>
          <PageHeading className="editorial-title">
            <TranslatedText text={"Care, in the right place."} />
          </PageHeading>
          <p>
            <TranslatedText
              text={
                "Explore hospitals, accreditations and procedure estimates."
              }
            />
          </p>
        </header>

        <HospitalsDirectoryClient
          initialHospitals={(hospitals || []).map((h) => ({
            ...h,
            point:locations?.find(p=>p.hospital_id===h.id)??null,
            cost_estimates: (h.cost_estimates || []).filter(hospitalProcedure),
          }))}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
