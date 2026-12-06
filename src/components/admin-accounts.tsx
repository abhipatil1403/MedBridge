import { supabaseAdmin } from "@/lib/supabase/admin";
import { PortalShell } from "./portal-shell";
import {
  AdminAccountDirectory,
  type AccountRow,
} from "./admin-account-directory";
export async function AdminAccounts() {
  const { data: profiles, error } = await supabaseAdmin
    .from("user_profiles")
    .select(
      "id,full_name,email,role,is_active,created_at,affiliated_hospital_id,hospital:hospitals!user_profiles_affiliated_hospital_id_fkey(name)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load account profiles.");
  return (
    <PortalShell
      role="admin"
      title="Patient & staff profiles"
      subtitle="Registered care profiles, staff roles and hospital affiliations."
    >
      <AdminAccountDirectory
        profiles={(profiles || []) as unknown as AccountRow[]}
      />
    </PortalShell>
  );
}
