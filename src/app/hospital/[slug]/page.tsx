import { VerifiedRating } from "@/components/verified-rating";
import { notFound } from "next/navigation";
import { getPublicHospital } from "@/lib/public-catalogue";
import { HospitalDetail } from "@/components/provider-detail";
import { hospitalProcedure } from "@/lib/catalogue-integrity";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { data: h } = await getPublicHospital((await params).slug);
  return {
    title: h ? h.name + " | MedBridge India" : "Hospital not found",
    description: h?.summary?.slice(0, 160),
  };
}
export default async function Page({ params }: Props) {
  const { data: h, error } = await getPublicHospital((await params).slug);
  if (error) throw new Error("Hospital catalog unavailable");
  if (!h) notFound();
  const { doctors, cost_estimates, ...hospital } = h;
  return (
    <><VerifiedRating kind="hospital" id={h.id}/><HospitalDetail
      hospital={hospital}
      doctors={doctors || []}
      costs={(cost_estimates || []).filter(hospitalProcedure)}
    /></>
  );
}
