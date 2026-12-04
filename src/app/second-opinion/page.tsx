import { supabaseAdmin } from "@/lib/supabase/admin";
import { SecondOpinionClient } from "./second-opinion-client";

export const revalidate = 60;

export default async function SecondOpinionPage() {
  // Fetch senior specialists across top specialties
  const { data: doctors } = await supabaseAdmin
    .from("doctors")
    .select("*, hospital:hospitals(*)")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("years_of_experience", { ascending: false })
    .limit(30);

  return <SecondOpinionClient doctors={doctors || []} />;
}
