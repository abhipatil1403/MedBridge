import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserProfile } from "@/types/database";

export async function loadPatientExport(
  profile: UserProfile,
  database: Pick<SupabaseClient, "from">,
) {
  if (profile.role !== "patient") throw new Error("Patient access required");
  const [casesResult, noticesResult] = await Promise.all([
    database
      .from("cases")
      .select("*")
      .eq("patient_id", profile.id)
      .order("created_at", { ascending: false }),
    database.from("notifications").select("*").eq("user_id", profile.id),
  ]);
  if (casesResult.error || noticesResult.error)
    throw new Error("Your records could not be loaded. Please try again.");
  const cases = casesResult.data || [];
  const ids = cases.map((c) => c.id);
  const tables = [
    "quotes",
    "quote_requests",
    "teleconsultations",
    "case_messages",
    "case_documents",
    "visa_letters",
  ] as const;
  const records = await Promise.all(
    tables.map(async (table) => {
      if (!ids.length) return [table, []] as const;
      let query = database.from(table).select("*").in("case_id", ids);
      if (table === "quotes")
        query = query
          .eq("is_verified", true)
          .in("status", ["sent", "accepted", "declined", "expired"]);
      const { data, error } = await query;
      if (error)
        throw new Error("Your records could not be loaded. Please try again.");
      return [table, data || []] as const;
    }),
  );
  return {
    export_version: "2.0.0",
    exported_at: new Date().toISOString(),
    patient_profile: {
      id: profile.id,
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      country: profile.country,
      country_code: profile.country_code,
      timezone: profile.timezone,
      preferred_currency: profile.preferred_currency,
      preferred_language: profile.preferred_language,
      role: profile.role,
      is_active: profile.is_active,
      created_at: profile.created_at,
    },
    medical_cases: cases.map(
      ({ guest_session_token: _token, ...record }) => record,
    ),
    ...Object.fromEntries(records),
    notifications: noticesResult.data || [],
  };
}
