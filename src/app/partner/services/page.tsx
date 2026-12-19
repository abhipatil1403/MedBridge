import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/portal-shell";
import { PartnerServicesDesk } from "@/components/partner-services-desk";
export default async function Page() {
  const actor = await getActor();
  if (!actor?.is_active) redirect("/login?next=/partner/services");
  if (actor.role === "admin") redirect("/admin/partners");
  if (actor.role !== "local_partner")
    redirect("/partner-with-us#apply");
  const business = await db
    .from("partner_businesses")
    .select("*")
    .eq("owner_id", actor.id)
    .maybeSingle();
  if (business.error) throw Error("Your partner business could not be loaded.");
  const bookings = business.data ? await db.from("workspace_items")
    .select("id",{head:true,count:"exact"}).eq("business_id",business.data.id)
    .eq("kind","partner_order").eq("status","open") : null;
  if (bookings?.error) throw Error("Booking count unavailable.");
  const listings = business.data
    ? await db
        .from("partner_service_listings")
        .select("*")
        .eq("business_id", business.data.id)
        .order("created_at", { ascending: false })
    : { data: [], error: null };
  if (listings.error) throw Error("Your services could not be loaded.");
  const ids = (listings.data || []).map((l) => l.id);
  const leads = ids.length
    ? await db
        .from("partner_service_enquiries")
        .select("id,listing_id,name,email,phone,message,status,created_at")
        .in("listing_id", ids)
        .order("created_at", { ascending: false })
        .limit(500)
    : { data: [], error: null };
  if (leads.error) throw Error("Your enquiries could not be loaded.");
  return (
    <PortalShell role="local_partner" title="My business & services">
      <PartnerServicesDesk
        initial={{
          requests: bookings?.count || 0,
          business: business.data,
          listings: listings.data,
          enquiries: leads.data,
        }}
        actor={{
          id: actor.id,
          role: actor.role,
          country: actor.country,
          country_code: actor.country_code,
          timezone: actor.timezone,
          phone: actor.phone,
        }}
      />
    </PortalShell>
  );
}
