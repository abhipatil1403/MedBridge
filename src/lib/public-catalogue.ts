import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Share each read between page content and metadata within this request only.
// Public catalogue updates and private workspace data remain fresh per request.
export const getPublicHospital = cache(async (slug: string) =>
  supabaseAdmin
    .from("hospitals")
    .select("*,doctors!doctors_primary_hospital_id_fkey(*),cost_estimates(*)")
    .eq("slug", slug)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .neq("doctors.compliance", "BLOCKED")
    .neq("doctors.verification", "Disputed")
    .neq("cost_estimates.compliance", "BLOCKED")
    .maybeSingle(),
);

export const getPublicDoctor = cache(async (slug: string) =>
  supabaseAdmin
    .from("doctors")
    .select("*,hospital:hospitals!doctors_primary_hospital_id_fkey(*)")
    .eq("slug", slug)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .neq("hospital.compliance", "BLOCKED")
    .neq("hospital.verification", "Disputed")
    .maybeSingle(),
);
