import {UiCopy} from "@/components/ui-copy";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/portal-shell";
import { PartnerServicesDesk } from "@/components/partner-services-desk";
import { PartnerExportButton } from "@/components/partner-export-button";
import { PartnerCsvImport } from "@/components/partner-csv-import";
import { computePartnerScorecard } from "@/lib/partner-scorecard";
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
    .select("status,amount:data->>amount,currency:data->>currency").eq("business_id",business.data.id)
    .eq("kind","partner_order").limit(1000) : null;
  if (bookings?.error) throw Error("Booking count unavailable.");
  const totals=new Map<string,number>();
  let unknown=0;
  for(const order of bookings?.data||[]){
    if(order.status!=="completed")continue;
    const currency=String(order.currency||"").toUpperCase();
    const amount=Number(order.amount);
    if(!/^[A-Z]{3}$/.test(currency)||!order.amount||!Number.isFinite(amount)||amount<0){unknown++;continue}
    totals.set(currency,(totals.get(currency)||0)+Math.round(amount*100));
  }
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
  const openOrders = (bookings?.data || []).filter((b) => b.status === "open").length;
  const scorecard = business.data
    ? computePartnerScorecard({
        orders: bookings?.data || [],
        listings: listings.data || [],
        enquiryCount: leads.data?.length || 0,
      })
    : null;
  return (
    <PortalShell role="local_partner" title="My business & services">
      {scorecard && (
        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium text-[#0B1F3A]">Performance &amp; inventory summary</h2>
              <p className="text-xs text-[#475569]"><UiCopy value="Derived from your recorded orders, listings and enquiries only."/></p>
            </div>
            <PartnerExportButton listings={listings.data || []} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            {[
              ["Completed bookings", scorecard.completed],
              ["Open / active orders", scorecard.active],
              ["Completion rate", scorecard.completionRate !== null ? `${scorecard.completionRate}%` : "No closed orders"],
              ["Cancellation rate", scorecard.cancellationRate !== null ? `${scorecard.cancellationRate}%` : "No closed orders"],
              ["Approved active listings", scorecard.activeListings],
              ["Pending review listings", scorecard.pendingListings],
              ["Cancelled / declined", scorecard.cancelled],
              ["Enquiries received", scorecard.enquiryCount],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
                <p className="text-[#475569]">{label}</p>
                <p className="mt-1 text-lg font-medium text-[#0B1F3A]">{value}</p>
              </div>
            ))}
          </div>
          {business.data?.status==="approved"&&<details className="space-y-2 border-t pt-3">
            <summary><UiCopy value="Completed order value"/></summary>
            <p><UiCopy value="Recorded quotes across up to 1,000 orders. Check settlements separately."/></p>
            {Array.from(totals).map(([unit,cents])=><p key={unit}>{unit} · {(cents/100).toFixed(2)}</p>)}
            <p><UiCopy value="Completed without usable price"/> · {unknown}</p>
          </details>}
          {business.data?.status === "approved" && (
            <PartnerCsvImport
              businessId={business.data.id}
              category={business.data.service_type}
              existingTitles={(listings.data || []).map((l) => String(l.title || ""))}
            />
          )}
        </section>
      )}
      <PartnerServicesDesk
        initial={{
          requests: openOrders,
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
