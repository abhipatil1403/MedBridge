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
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .neq("doctors.compliance", "BLOCKED")
    .eq("doctors.is_active", true)
    .is("doctors.deleted_at", null)
    .neq("doctors.verification", "Disputed")
    .neq("cost_estimates.compliance", "BLOCKED")
    .eq("cost_estimates.is_active", true)
    .is("cost_estimates.deleted_at", null)
    .maybeSingle(),
);

export const getPublicDoctor = cache(async (slug: string) =>
  supabaseAdmin
    .from("doctors")
    .select("*,hospital:hospitals!doctors_primary_hospital_id_fkey(*)")
    .eq("slug", slug)
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .neq("hospital.compliance", "BLOCKED")
    .eq("hospital.is_active", true)
    .is("hospital.deleted_at", null)
    .neq("hospital.verification", "Disputed")
    .maybeSingle(),
);

export const getPublicTreatments = cache(async () =>
  supabaseAdmin
    .from("treatment_directory")
    .select("*")
    .eq("is_active", true)
    .is("deleted_at", null)
    .order("name"),
);
