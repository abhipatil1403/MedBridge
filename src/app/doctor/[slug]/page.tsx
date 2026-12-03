import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DoctorDetail } from "@/components/provider-detail";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
async function doctor(slug: string) {
  return supabaseAdmin
    .from("doctors")
    .select("*")
    .eq("slug", slug)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed")
    .maybeSingle();
}
export async function generateMetadata({ params }: Props) {
  const { data: d } = await doctor((await params).slug);
  return {
    title: d ? d.full_name + " | MedBridge India" : "Specialist not found",
    description: d
      ? [d.specialty, d.qualifications, d.hospital_affiliation_name]
          .filter(Boolean)
          .join(" · ")
      : undefined,
  };
}
export default async function Page({ params }: Props) {
  const { data: d, error } = await doctor((await params).slug);
  if (error) throw new Error("Specialist catalog unavailable");
  if (!d) notFound();
  if (d.primary_hospital_id) {
    const { data: h } = await supabaseAdmin
      .from("hospitals")
      .select("*")
      .eq("id", d.primary_hospital_id)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .maybeSingle();
    d.hospital = h;
  }
  return <DoctorDetail doctor={d} />;
}
