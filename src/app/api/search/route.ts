import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";

    if (!q) {
      return NextResponse.json({
        query: "",
        treatments: [],
        hospitals: [],
        doctors: [],
        specialties: [],
      });
    }

    const pattern = `%${q}%`;

    // Query 4 tables simultaneously using Promise.all
    const [hospitalsRes, doctorsRes, treatmentsRes, specialtiesRes] =
      await Promise.all([
        supabaseAdmin
          .from("hospitals")
          .select(
            "id, name, slug, city, accreditations, public_rating, image_url",
          )
          .eq("is_active", true)
          .is("deleted_at", null)
          .neq("compliance", "BLOCKED")
          .neq("verification", "Disputed")
          .or(
            `name.ilike.${pattern},city.ilike.${pattern},summary.ilike.${pattern}`,
          )
          .limit(5),

        supabaseAdmin
          .from("doctors")
          .select(
            "id, full_name, slug, specialty, city, hospital_affiliation_name, teleconsult_fee_usd, image_url, public_rating",
          )
          .eq("is_active", true)
          .is("deleted_at", null)
          .neq("compliance", "BLOCKED")
          .neq("verification", "Disputed")
          .or(
            `full_name.ilike.${pattern},specialty.ilike.${pattern},city.ilike.${pattern}`,
          )
          .limit(5),

        supabaseAdmin
          .from("cost_estimates")
          .select(
            "id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, hospital:hospitals!inner(name, city, slug)",
          )
          .neq("compliance", "BLOCKED")
          .eq("is_active", true)
          .is("deleted_at", null)
          .eq("hospital.is_active", true)
          .is("hospital.deleted_at", null)
          .neq("hospital.compliance", "BLOCKED")
          .neq("hospital.verification", "Disputed")
          .or(`treatment_name.ilike.${pattern},specialty_name.ilike.${pattern}`)
          .limit(5),

        supabaseAdmin
          .from("specialties")
          .select("id, name, slug, category")
          .or(`name.ilike.${pattern},category.ilike.${pattern}`)
          .limit(4),
      ]);

    return NextResponse.json({
      query: q,
      treatments: treatmentsRes.data || [],
      hospitals: hospitalsRes.data || [],
      doctors: doctorsRes.data || [],
      specialties: specialtiesRes.data || [],
    });
  } catch (error: any) {
    console.error("Omnisearch API Error:", error);
    return NextResponse.json(
      { error: error.message || "Search failed" },
      { status: 500 },
    );
  }
}
