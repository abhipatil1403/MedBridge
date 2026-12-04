import { supabaseAdmin } from "@/lib/supabase/admin";
import { VideoConsultClient } from "./video-consult-client";

export const revalidate = 60;

export default async function VideoConsultPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialDoctorId =
    typeof resolvedParams.doctorId === "string" ? resolvedParams.doctorId : "";

  // Query all active doctors with hospitals
  const { data: doctors } = await supabaseAdmin
    .from("doctors")
    .select("*, hospital:hospitals(*)")
    .neq("compliance", "BLOCKED")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("verification", "Disputed")
    .order("years_of_experience", { ascending: false });

  return (
    <VideoConsultClient
      doctors={doctors || []}
      initialDoctorId={initialDoctorId}
    />
  );
}
