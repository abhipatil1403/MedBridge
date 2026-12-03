import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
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
        "id,name,slug,city,accreditations,bed_count,image_url,cost_estimates(treatment_name,specialty_name,min_cost_usd,max_cost_usd,hospital_stay_days,inclusions,exclusions,is_estimate)",
      )
      .in("id", ids)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("doctors")
      .select(
        "id,full_name,slug,city,specialty,qualifications,years_of_experience,teleconsult_fee_usd,hospital_affiliation_name,image_url",
      )
      .in("id", ids)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed"),
  ]);
  if (h.error || d.error)
    return NextResponse.json(
      { error: "Comparison unavailable" },
      { status: 500 },
    );
  return NextResponse.json({ hospitals: h.data, doctors: d.data });
}
