import { PartnerPageContent } from "@/components/partner-page-content";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export const metadata = { title: "Partner with us | MedBridge India" };
export default async function Page() {
  const [actor, result] = await Promise.all([
    getActor(),
    db
      .from("partner_service_listings")
      .select(
        "id,title,description,category,city,country,price,currency,price_unit,booking_url,coupon_code,offer_terms,offer_expires_at,business:partner_businesses!inner(name,status)",
      )
      .eq("status", "approved")
      .eq("is_active", true)
      .eq("business.status", "approved")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  if (result.error)
    throw Error("The partner directory could not be loaded. Please retry.");
  const ownBusiness =
    actor?.is_active && actor.role === "local_partner"
      ? await db
          .from("partner_businesses")
          .select("id,name,status")
          .eq("owner_id", actor.id)
          .maybeSingle()
      : null;
  if (ownBusiness?.error)
    throw Error("Your partner workspace could not be checked. Please retry.");
  const ratings = result.data.length ? await db.from("partner_rating_summary").select("*").in("listing_id",result.data.map(r=>r.id)) : null;
  const cases = actor?.role==="patient" ? await db.from("cases").select("id,case_number").eq("patient_id",actor.id).order("created_at",{ascending:false}) : null;
  const profile = actor
    ? {
        cases: cases?.data || [],
        id: actor.id,
        full_name: actor.full_name,
        role: actor.role,
        country: actor.country,
        country_code: actor.country_code,
        timezone: actor.timezone,
        phone: actor.phone,
      }
    : null;
  return <PartnerPageContent profile={profile} business={ownBusiness?.data || null} listings={result.data.map(row=>({...row,feedback:ratings?.data?.find(r=>r.listing_id===row.id)}))} />;
}
