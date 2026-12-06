import { getActor } from "@/lib/workflow";
import { redirect } from "next/navigation";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/portal-shell";
import { AdminPartnerReviews } from "@/components/admin-partner-reviews";
export default async function Page() {
  const actor = await getActor();
  if (!actor?.is_active) redirect("/login?next=/admin/partners");
  if (actor.role !== "admin") redirect("/profile");
  const [businesses, listings] = await Promise.all([
    db
      .from("partner_businesses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000),
    db
      .from("partner_service_listings")
      .select("*,business:partner_businesses(name,status,contact_email)")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  if (businesses.error || listings.error)
    throw Error("Partner reviews could not be loaded.");
  return (
    <PortalShell role="admin" title="Partner applications & listings">
      <AdminPartnerReviews
        initial={{ businesses: businesses.data, listings: listings.data }}
      />
    </PortalShell>
  );
}
