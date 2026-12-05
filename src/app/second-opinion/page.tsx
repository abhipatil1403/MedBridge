import { supabaseAdmin } from "@/lib/supabase/admin";
import { SecondOpinionClient } from "./second-opinion-client";

export const revalidate = 60;

export default async function SecondOpinionPage() {
  // Fetch senior specialists across top specialties
  const { data: doctors, error } = await supabaseAdmin
    .from("doctors")
    .select("*, hospital:hospitals(*)")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("years_of_experience", { ascending: false })
    .limit(500);
  if (error)
    throw new Error(
      "The specialist directory could not be loaded. Please try again.",
    );

  return <SecondOpinionClient doctors={doctors || []} />;
}
