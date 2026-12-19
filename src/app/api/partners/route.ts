import { NextRequest, NextResponse } from "next/server";
import { sameOrigin } from "@/lib/request-security";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { businessInput, listingInput } from "@/lib/partner-marketplace";
import { consultUuid } from "@/lib/consultation-policy";
const privateJson = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const failure = (e: unknown) =>
  privateJson(
    {
      error:
        e instanceof Error ? e.message : "Partner services are unavailable.",
    },
    Number((e as any)?.status) || 400,
  );
async function actorFor(roles: string[]) {
  const actor = await getActor();
  if (!actor?.is_active)
    throw Object.assign(Error("Sign in to continue."), { status: 401 });
  if (!roles.includes(actor.role))
    throw Object.assign(
      Error("This action is not available for your account."),
      { status: 403 },
    );
  return actor;
}
async function ownBusiness(actor: any, id?: string) {
  let q = db.from("partner_businesses").select("*");
  if (id) q = q.eq("id", id);
  if (actor.role !== "admin") q = q.eq("owner_id", actor.id);
  const r = await q.maybeSingle();
  if (r.error || !r.data)
    throw Object.assign(Error("Business unavailable."), { status: 404 });
  return r.data;
}
export async function GET(req: NextRequest) {
  try {
    const mode = req.nextUrl.searchParams.get("mode") || "public";
    if (mode === "public") {
      const r = await db
        .from("partner_service_listings")
        .select(
          "id,business_id,title,description,category,city,country,price,currency,price_unit,booking_url,coupon_code,offer_terms,offer_expires_at,business:partner_businesses!inner(name,website,status)",
        )
        .eq("status", "approved")
        .eq("is_active", true)
        .eq("business.status", "approved")
        .order("created_at", { ascending: false })
        .limit(500);
      if (r.error) throw Error("Partner services could not be loaded.");
      return NextResponse.json(
        { listings: r.data },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (mode === "admin") {
      await actorFor(["admin"]);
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
      return privateJson({
        businesses: businesses.data,
        listings: listings.data,
      });
    }
    const actor = await actorFor(["local_partner", "admin"]);
    const r = await db
      .from("partner_businesses")
      .select("*")
      .eq("owner_id", actor.id)
      .maybeSingle();
    if (r.error) throw Error("Your business could not be loaded.");
    if (!r.data)
      return privateJson({ business: null, listings: [], enquiries: [] });
    const listings = await db
      .from("partner_service_listings")
      .select("*")
      .eq("business_id", r.data.id)
      .order("created_at", { ascending: false });
    if (listings.error) throw Error("Your services could not be loaded.");
    const ids = listings.data.map((l) => l.id);
    const leads = ids.length
      ? await db
          .from("partner_service_enquiries")
          .select("id,listing_id,name,email,phone,message,status,created_at")
          .in("listing_id", ids)
          .order("created_at", { ascending: false })
          .limit(500)
      : { data: [], error: null };
    if (leads.error) throw Error("Your enquiries could not be loaded.");
    return privateJson({
      business: r.data,
      listings: listings.data,
      enquiries: leads.data,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const b = await req.json();
    if (b.action === "schedule") {
      const actor = await actorFor(["local_partner","patient","provider_owner","admin"]);
      const permissions: Record<string,string[]> = {
        local_partner: ["inventory","add","toggle","read","schedule","cancel","complete"],
        patient: ["read","confirm","cancel"],
        provider_owner: ["hospital","approve","decline"],
        admin: ["link"],
      };
      if (!permissions[actor.role]?.includes(b.input?.action))
        return privateJson({error:"This scheduling action is not available."},403);
      const result = await db.rpc("mb_partner_schedule", {p_actor:actor.id,p_input:b.input});
      if (result.error) {
        const message = result.error.code === "P0001" ? result.error.message :
          result.error.code === "23505" ? "This resource already exists." :
          "Could not update the schedule. Check the details and schedule migration.";
        return privateJson({error:message},400);
      }
      return privateJson(result.data);
    }
    if (b.action === "enquire") {
      const actor = await actorFor(["patient"]);
      if (
        !consultUuid(b.listingId) ||
        typeof b.message !== "string" ||
        b.message.trim().length < 10 ||
        b.message.length > 1500 ||
        b.consent !== true
      )
        throw Error(
          "Describe the service you need and consent to sharing your contact details.",
        );
      const r = await db
        .from("partner_service_listings")
        .select("id,business:partner_businesses!inner(status)")
        .eq("id", b.listingId)
        .eq("status", "approved")
        .eq("is_active", true)
        .eq("business.status", "approved")
        .maybeSingle();
      if (r.error || !r.data)
        throw Error("This service is no longer available.");
      if (b.caseId) {
        const own = await db
          .from("cases")
          .select("id")
          .eq("id", b.caseId)
          .eq("patient_id", actor.id)
          .maybeSingle();
        if (!own.data) throw Error("Choose one of your own cases.");
      }
      const count = await db
        .from("partner_service_enquiries")
        .select("id", { head: true, count: "exact" })
        .eq("patient_id", actor.id)
        .gte("created_at", new Date(Date.now() - 3600000).toISOString());
      if (count.error)
        throw Error("Enquiry availability could not be checked.");
      if ((count.count || 0) >= 10)
        throw Error("Please wait before sending more enquiries.");
      const saved = await db
        .from("partner_service_enquiries")
        .insert({
          listing_id: b.listingId,
          patient_id: actor.id,
          case_id: b.caseId || null,
          name: actor.full_name,
          email: actor.email,
          phone: actor.phone,
          message: b.message.trim(),
        })
        .select("id")
        .single();
      if (saved.error) throw Error("Your enquiry was not saved. Please retry.");
      return privateJson({ id: saved.data.id, saved: true });
    }
    const actor = await actorFor(["local_partner", "admin"]);
    if (actor.role === "admin" && b.action !== "review-listing")
      return privateJson({error:"Use a dedicated partner account."},403);
    if (b.action === "apply") {
      const payload = businessInput(b);
      const r = await db.rpc("mb_partner_apply", {
        p_actor: actor.id,
        p_payload: payload,
      });
      if (r.error) throw Error(r.error.message);
      return privateJson({ business: r.data }, 201);
    }
    if (b.action === "review-listing") {
      if (actor.role !== "admin")
        throw Object.assign(Error("Admin review required."), { status: 403 });
      if (!["approved", "rejected"].includes(b.status) || !consultUuid(b.id))
        throw Error("Choose a listing and review decision.");
      const r = await db
        .from("partner_service_listings")
        .select("business_id")
        .eq("id", b.id)
        .single();
      if (r.error) throw Error("Listing unavailable.");
      const business = await ownBusiness(actor, r.data.business_id);
      if (b.status === "approved" && business.status !== "approved")
        throw Error(
          "Approve the business application before publishing its services.",
        );
      const saved = await db
        .from("partner_service_listings")
        .update({
          status: b.status,
          review_note: String(b.note || "").slice(0, 1000),
          reviewed_by: actor.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", b.id);
      if (saved.error) throw Error("Review was not saved.");
      return privateJson({ saved: true });
    }
    if (b.action === "lead-status") {
      if (
        !["new", "contacted", "closed"].includes(b.status) ||
        !consultUuid(b.id)
      )
        throw Error("Choose a valid enquiry status.");
      const lead = await db
        .from("partner_service_enquiries")
        .select("listing_id")
        .eq("id", b.id)
        .single();
      if (lead.error) throw Error("Enquiry unavailable.");
      const listing = await db
        .from("partner_service_listings")
        .select("business_id")
        .eq("id", lead.data.listing_id)
        .single();
      if (listing.error) throw Error("Service unavailable.");
      await ownBusiness(actor, listing.data.business_id);
      const saved = await db
        .from("partner_service_enquiries")
        .update({ status: b.status })
        .eq("id", b.id);
      if (saved.error) throw Error("Enquiry status was not saved.");
      return privateJson({ saved: true });
    }
    if (!["save-listing", "toggle"].includes(b.action))
      throw Error("Choose a partner action.");
    let business;
    if (b.id) {
      if (!consultUuid(b.id)) throw Error("Listing unavailable.");
      const listing = await db
        .from("partner_service_listings")
        .select("business_id")
        .eq("id", b.id)
        .single();
      if (listing.error) throw Error("Listing unavailable.");
      business = await ownBusiness(actor, listing.data.business_id);
    } else business = await ownBusiness(actor, b.businessId);
    if (b.action === "toggle") {
      if (!b.id || typeof b.active !== "boolean")
        throw Error("Choose an availability setting.");
      const saved = await db
        .from("partner_service_listings")
        .update({ is_active: b.active, updated_at: new Date().toISOString() })
        .eq("id", b.id)
        .eq("business_id", business.id);
      if (saved.error) throw Error("Availability was not saved.");
      return privateJson({ saved: true });
    }
    const input = listingInput(b);
    if (input.category !== business.service_type)
      throw Error("Submit services under your verified business category.");
    const payload = {
      ...input,
      business_id: business.id,
      status: "pending",
      review_note: null,
      reviewed_by: null,
      reviewed_at: null,
      updated_at: new Date().toISOString(),
    };
    const saved = b.id
      ? await db
          .from("partner_service_listings")
          .update(payload)
          .eq("id", b.id)
          .eq("business_id", business.id)
          .select("id")
          .single()
      : await db
          .from("partner_service_listings")
          .insert(payload)
          .select("id")
          .single();
    if (saved.error) throw Error("Your service was not saved. Please retry.");
    return privateJson({ id: saved.data.id, saved: true });
  } catch (e) {
    return failure(e);
  }
}
