import { supabaseAdmin as db } from "./supabase/admin";
/** One server read for the displayed directory; account emails never enter public props. */
export async function annotateProviderReadiness<T extends { id: string }>(
  doctors: T[],
) {
  if (!doctors.length) return [];
  const r = await db
    .from("user_profiles")
    .select("affiliated_doctor_id")
    .eq("role", "doctor")
    .eq("is_active", true)
    .in(
      "affiliated_doctor_id",
      doctors.map((d) => d.id),
    );
  if (r.error)
    return doctors.map((d) => ({ ...d, consultations_available: undefined }));
  const connected = new Set(r.data.map((a) => a.affiliated_doctor_id));
  return doctors.map((d) => ({
    ...d,
    consultations_available: connected.has(d.id),
  }));
}
