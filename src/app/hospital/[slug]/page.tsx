import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { HospitalDetail } from "@/components/provider-detail";
import { hospitalProcedure } from "@/lib/catalogue-integrity";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
async function hospital(slug: string) {
  return supabaseAdmin
    .from("hospitals")
    .select("*")
    .eq("slug", slug)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .maybeSingle();
}
export async function generateMetadata({ params }: Props) {
  const { data: h } = await hospital((await params).slug);
  return {
    title: h ? h.name + " | MedBridge India" : "Hospital not found",
    description: h?.summary?.slice(0, 160),
  };
}
export default async function Page({ params }: Props) {
  const { data: h, error } = await hospital((await params).slug);
  if (error) throw new Error("Hospital catalog unavailable");
  if (!h) notFound();
  const [d, c] = await Promise.all([
    supabaseAdmin
      .from("doctors")
      .select("*")
      .eq("primary_hospital_id", h.id)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("cost_estimates")
      .select("*")
      .eq("hospital_id", h.id)
      .neq("compliance", "BLOCKED")
      .order("min_cost_usd"),
  ]);
  if (d.error || c.error) throw new Error("Hospital details unavailable");
  return (
    <HospitalDetail
      hospital={h}
      doctors={d.data || []}
      costs={(c.data || []).filter(hospitalProcedure)}
    />
  );
}
