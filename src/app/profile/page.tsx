import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ProfileSettings } from "./profile-settings";
export const dynamic = "force-dynamic";
export const metadata = { title: "Your account | MedBridge India" };
export default async function ProfilePage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/profile");
  let hospitalName: string | null = null;
  if (actor.role === "provider_owner" && actor.affiliated_hospital_id) {
    const { data, error } = await supabaseAdmin
      .from("hospitals")
      .select("name")
      .eq("id", actor.affiliated_hospital_id)
      .maybeSingle();
    if (error) throw new Error("Could not load your hospital affiliation.");
    hospitalName = data?.name || null;
  }
  return (
    <ProfileSettings
      profile={{
        id: actor.id,
        full_name: actor.full_name,
        email: actor.email,
        phone: actor.phone,
        country: actor.country,
        country_code: actor.country_code,
        timezone: actor.timezone,
        preferred_currency: actor.preferred_currency,
        preferred_language: actor.preferred_language,
        role: actor.role,
        is_active: actor.is_active,
        created_at: actor.created_at,
      }}
      hospitalName={hospitalName}
    />
  );
}
