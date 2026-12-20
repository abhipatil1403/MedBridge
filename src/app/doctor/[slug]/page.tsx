import { VerifiedRating } from "@/components/verified-rating";
import { notFound } from "next/navigation";
import { getPublicDoctor } from "@/lib/public-catalogue";
import { DoctorDetail } from "@/components/provider-detail";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { data: d } = await getPublicDoctor((await params).slug);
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
  const { data: d, error } = await getPublicDoctor((await params).slug);
  if (error) throw new Error("Specialist catalog unavailable");
  if (!d) notFound();
  return <><VerifiedRating kind="doctor" id={d.id}/><DoctorDetail doctor={d} /></>;
}
