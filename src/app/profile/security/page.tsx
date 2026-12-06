import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountSecurity } from "@/components/account-security";
export default async function Page() {
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) redirect("/login?next=/profile/security");
  return (
    <div className="container-custom py-10">
      <a href="/profile" className="text-sm text-[#0b5c4c]">
        Back to account
      </a>
      <h1 className="text-3xl font-medium my-6">Account security</h1>
      <AccountSecurity />
    </div>
  );
}
