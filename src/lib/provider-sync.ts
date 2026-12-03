import { supabaseAdmin } from "@/lib/supabase/admin";
export interface ProviderAffiliationResult {
  hospital: any;
  doctor: any;
  doctorIds: string[];
}
export async function syncProviderAffiliation(
  profile: any,
): Promise<ProviderAffiliationResult> {
  if (!profile?.affiliated_hospital_id)
    throw new Error("Provider hospital affiliation is required");
  const { data: hospital, error } = await supabaseAdmin
    .from("hospitals")
    .select("*")
    .eq("id", profile.affiliated_hospital_id)
    .single();
  if (error || !hospital) throw new Error("Affiliated hospital not found");
  const { data: doctors } = await supabaseAdmin
    .from("doctors")
    .select("*")
    .eq("primary_hospital_id", hospital.id);
  const doctor =
    (doctors || []).find((d) => d.id === profile.affiliated_doctor_id) || null;
  return { hospital, doctor, doctorIds: (doctors || []).map((d) => d.id) };
}
