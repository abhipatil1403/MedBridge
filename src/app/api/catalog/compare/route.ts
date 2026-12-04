import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hospitalProcedure } from "@/lib/catalogue-integrity";
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") || "")
    .split(",")
    .filter((id) => /^[a-f0-9-]{36}$/i.test(id))
    .slice(0, 4);
  if (!ids.length) return NextResponse.json({ hospitals: [], doctors: [] });
  const [h, d] = await Promise.all([
    supabaseAdmin
      .from("hospitals")
      .select(
        "id,name,slug,city,accreditations,bed_count,image_url,cost_estimates(treatment_name,specialty_name,min_cost_usd,max_cost_usd,hospital_stay_days,inclusions,exclusions,is_estimate,compliance)",
      )
      .in("id", ids)
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("doctors")
      .select(
        "id,full_name,slug,city,specialty,qualifications,years_of_experience,teleconsult_fee_usd,hospital_affiliation_name,image_url",
      )
      .in("id", ids)
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
  ]);
  if (h.error || d.error)
    return NextResponse.json(
      { error: "Comparison unavailable" },
      { status: 500 },
    );
  return NextResponse.json({
    hospitals: (h.data || []).map((h) => ({
      ...h,
      cost_estimates: (h.cost_estimates || []).filter(hospitalProcedure),
    })),
    doctors: d.data,
  });
}
