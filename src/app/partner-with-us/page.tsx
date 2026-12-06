import { PageHeading } from "@/components/page-heading";
import { PartnerApplication } from "@/components/partner-application";
import { PublicPartnerServices } from "@/components/public-partner-services";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { Building2, ShieldCheck, Tag, MessagesSquare } from "lucide-react";
import Link from "next/link";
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
  const profile = actor
    ? {
        id: actor.id,
        full_name: actor.full_name,
        role: actor.role,
        country: actor.country,
        country_code: actor.country_code,
        timezone: actor.timezone,
        phone: actor.phone,
      }
    : null;
  return (
    <div className="editorial-page space-y-12">
      <header className="public-page-heading">
        <p className="editorial-eyebrow">Partner with us</p>
        <PageHeading className="editorial-title">
          Make your service part of a better journey.
        </PageHeading>
        <p className="max-w-3xl">
          Connect your hospital, travel platform, local transport, stays or care
          support with people planning care in India. Present your services,
          rates and agreed offers through your own partner workspace.
        </p>
      </header>
      <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <section className="space-y-7">
          <div className="rounded-2xl border border-[#dce6df] bg-[#f5f8f6] p-6">
            <h2 className="text-2xl font-medium tracking-tight">
              A clear route from application to enquiries.
            </h2>
            <ol className="mt-6 space-y-6">
              {[
                [
                  Building2,
                  "Share your business",
                  "Create a dedicated partner account and tell us what you provide, where you operate and how to verify your credentials.",
                ],
                [
                  ShieldCheck,
                  "Complete a review",
                  "An administrator reviews your application. Business approval and individual listing approval are separate checks.",
                ],
                [
                  Tag,
                  "Publish transparent services",
                  "Add rates or a request-a-quote option, booking links and any agreed coupon terms. Updates return to review before publication.",
                ],
                [
                  MessagesSquare,
                  "Manage enquiries",
                  "Receive consented service requests in your dashboard, follow up and track each enquiry's status.",
                ],
              ].map(([Icon, title, description], i) => {
                const I = Icon as typeof Building2;
                return (
                  <li key={String(title)} className="flex gap-4">
                    <I size={21} className="mt-1 shrink-0 text-[#0b5c4c]" />
                    <div>
                      <p className="text-base font-medium">
                        0{i + 1} · {String(title)}
                      </p>
                      <p className="mt-2 text-sm leading-7 text-slate-500">
                        {String(description)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="text-sm leading-7 text-slate-500">
            Commercial terms and any integration with a booking platform are
            agreed individually. A listing does not imply an API integration or
            a partnership with another brand. Discounts are published only when
            submitted with terms and approved.
          </p>
          <a href="#partner-services" className="editorial-button-outline">
            Explore published services ↓
          </a>
        </section>
        {ownBusiness?.data ? (
          <section className="self-start rounded-2xl border border-[#dce6df] bg-white p-7">
            <p className="editorial-eyebrow">Your partner workspace</p>
            <h2 className="mt-3 text-2xl font-medium tracking-tight">
              {ownBusiness.data.name}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              Your business application is {ownBusiness.data.status}. Manage
              your services, rates, offers and customer enquiries from your
              dashboard.
            </p>
            <Link href="/partner/services" className="editorial-button mt-6">
              Open partner dashboard →
            </Link>
          </section>
        ) : (
          <PartnerApplication profile={profile} />
        )}
      </div>
      <PublicPartnerServices listings={result.data || []} profile={profile} />
    </div>
  );
}
