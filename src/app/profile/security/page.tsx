import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountSecurity } from "@/components/account-security";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
export default async function Page() {
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) redirect("/login?next=/profile/security");
  const { data: profile } = await supabaseAdmin
    .from("user_profiles")
    .select("role,is_active")
    .eq("id", data.user.id)
    .single();
  if (!profile?.is_active) redirect("/login");
  const role =
    profile.role === "family_co_decider"
      ? "patient"
      : profile.role === "case_manager"
        ? "coordinator"
        : profile.role;
  return (
    <PortalShell role={role as PortalRole} title="Account security">
      <AccountSecurity />
    </PortalShell>
  );
}
