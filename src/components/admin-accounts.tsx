import { supabaseAdmin } from "@/lib/supabase/admin";
import { PortalShell } from "./portal-shell";
import Link from "./workspace-link";
export async function AdminAccounts() {
  const { data: profiles, error } = await supabaseAdmin
    .from("user_profiles")
    .select(
      "id,full_name,email,role,is_active,affiliated_hospital_id,hospital:hospitals!user_profiles_affiliated_hospital_id_fkey(name)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load account profiles.");
  return (
    <PortalShell
      role="admin"
      title="Patient & staff profiles"
      subtitle="Registered care profiles, staff roles and hospital affiliations."
    >
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#f7f9f8]">
            <tr>
              <th className="p-4">Name & email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Hospital</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(profiles || []).map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <p className="font-medium">{p.full_name}</p>
                  <p className="text-slate-500 mt-1">
                    {p.email || "No email provided"}
                  </p>
                </td>
                <td className="p-4 capitalize">
                  {p.role.replaceAll("_", " ")}
                </td>
                <td className="p-4">{p.is_active ? "Active" : "Inactive"}</td>
                <td className="p-4">
                  {p.affiliated_hospital_id ? (
                    <Link
                      className="text-[#0B5C4C]"
                      href={`/admin/providers?hospital=${p.affiliated_hospital_id}`}
                    >
                      {(p.hospital as any)?.name || "Open hospital"}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalShell>
  );
}
