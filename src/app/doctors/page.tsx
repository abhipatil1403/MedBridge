import { annotateProviderReadiness } from "@/lib/provider-readiness";
import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DoctorsDirectoryClient } from "./doctors-client";
import { ShieldCheck } from "@/components/ui-icons";

export const dynamic = "force-dynamic";

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialSpecialty =
    typeof resolvedParams.specialty === "string"
      ? resolvedParams.specialty
      : "";
  const initialCity =
    typeof resolvedParams.city === "string" ? resolvedParams.city : "";
  const initialSearch =
    typeof resolvedParams.search === "string"
      ? resolvedParams.search
      : typeof resolvedParams.q === "string"
        ? resolvedParams.q
        : "";

  const { data: doctors } = await supabaseAdmin
    .from("doctors")
    .select("*")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("years_of_experience", { ascending: false });

  return (
    <div className="editorial-page">
      <div>
        <header className="public-page-heading">
          <p className="editorial-eyebrow">
            <TranslatedText text={"Find your specialist"} />
          </p>
          <PageHeading className="editorial-title">
            <TranslatedText text={"A specialist you can speak to."} />
          </PageHeading>
          <p>
            <TranslatedText
              text={"Compare experience, credentials and consultation fees."}
            />
          </p>
        </header>

        <DoctorsDirectoryClient
          initialDoctors={await annotateProviderReadiness(doctors || [])}
          initialSpecialty={initialSpecialty}
          initialCity={initialCity}
          initialSearch={initialSearch}
        />
      </div>
    </div>
  );
}
