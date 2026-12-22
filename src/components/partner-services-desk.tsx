"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { confirmAction } from "@/components/confirmation-provider";
import { FeedbackMessage } from "@/components/feedback";
import { useState } from "react";
import {
  Plus,
  Building2,
  Tag,
  MessagesSquare,
  ExternalLink,
} from "@/components/ui-icons";
import { EditorialDialog } from "./editorial-dialog";
import { CountrySelect } from "./country-fields";
import { PartnerApplication } from "./partner-application";
import { ServiceSchedule } from "./service-schedule";
import { SERVICE_CURRENCIES } from "@/lib/partner-marketplace";
import { responseJson } from "@/lib/http-response";
export function PartnerServicesDesk({
  initial,
  actor,
}: {
  initial: any;
  actor: any;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [data, setData] = useState(initial),
    [editing, setEditing] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [country, setCountry] = useState(""),
    [tab, setTab] = useState("services");
  async function reload() {
    setData(
      await responseJson(
        await fetch("/api/partners?mode=own", { cache: "no-store" }),
      ),
    );
  }
  async function action(body: any) {
    if (busy) return;
    if (
      body.action === "toggle" &&
      !body.active &&
      !(await confirmAction({
        title: "Pause this service listing?",
        message:
          "Patients will no longer see this listing as available. Existing enquiries remain in your workspace.",
        label: "Pause listing",
      }))
    )
      return;
    setBusy(true);
    setError("");
    try {
      await responseJson(
        await fetch("/api/partners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      await reload();
      setNotice("Changes saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!data.business)
    return <PartnerApplication profile={actor} onSaved={() => void reload()} />;
  const business = data.business,
    listings = data.listings || [],
    enquiries = data.enquiries || [];
  const edit = (listing: any) => {
    setError("");
    setCountry(listing?.country || business.country);
    setEditing(listing || { new: true });
  };
  return (
    <section className="space-y-6">
      <div className="provider-summary flex flex-wrap items-start justify-between gap-5 rounded-2xl border border-[#dce6df] bg-[#f5f8f6] p-6">
        <div>
          <p className="editorial-eyebrow"><UiCopy value="Your business"/></p>
          <h2 className="text-2xl font-medium">{business.name}</h2>
          <p className="mt-2 text-sm text-slate-500">
            {business.service_type} · {business.city}, {business.country}
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            {business.description}
          </p>
          {business.website && (
            <a
              href={business.website}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm text-[#0b5c4c]"
            >
              <UiCopy value="Business website"/> <ExternalLink size={14} />
            </a>
          )}
        </div>
        <span className="rounded-full border border-[#cbded0] bg-white px-4 py-2 text-sm text-[#0b5c4c]">
          <UiCopy value="Application:"/> {business.status}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <a className="editorial-button" href="/workspace/services"><UiCopy value="Service bookings ·"/> {initial.requests} <UiCopy value="open"/></a>
        {business.status === "approved" && business.service_type !== "Other services" &&
          <ServiceSchedule mode="inventory" role="local_partner"/>}
        {business.service_type === "Transport" && <a className="partner-text-link" href="/partner?view=assignments"><UiCopy value="Assigned trips"/></a>}
      </div>
      {business.status !== "approved" && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800">
          {business.status === "pending"
            ? uiLabel("Your business is under review. You can prepare service listings now. They remain private until both your business and the individual listing are approved.")
            : uiLabel("Your application was not approved. Contact the care team to discuss the review. Your listings are not shown publicly.")}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          [Building2, "Services", listings.length],
          [
            Tag,
            "Waiting for listing review",
            listings.filter((l: any) => l.status === "pending").length,
          ],
          [
            MessagesSquare,
            "Open booking requests",
            initial.requests,
          ],
        ].map(([Icon, label, count]) => {
          const I = Icon as typeof Building2;
          return (
            <div
              className="portal-panel rounded-2xl border border-slate-200 p-5"
              key={String(label)}
            >
              <I size={21} className="text-[#0b5c4c]" />
              <p className="mt-3 text-2xl font-medium">{String(count)}</p>
              <p className="mt-1 text-sm text-slate-500">{String(label)}</p>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex gap-4">
          {["services", "enquiries"].map((t) => (
            <button
              key={t}
              className={
                "text-sm " +
                (tab === t ? "font-medium text-[#0b5c4c]" : "text-slate-500")
              }
              onClick={() => setTab(t)}
            >
              {t === "services" ? "My services & offers" : uiLabel("Direct enquiries")}
            </button>
          ))}
        </div>
        <button className="editorial-button" onClick={() => edit(null)}>
          <Plus size={16} />
          <UiCopy value="Add a service"/>
        </button>
      </div>
      {error && !editing && (
        <FeedbackMessage role="alert" className="text-sm text-rose-700">
          {error}
        </FeedbackMessage>
      )}
      {notice && (
        <FeedbackMessage role="status" className="text-sm text-[#0b5c4c]">
          {notice}
        </FeedbackMessage>
      )}
      {tab === "services" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {listings.map((l: any) => (
            <article
              key={l.id}
              className="portal-panel space-y-3 rounded-2xl border border-slate-200 p-5"
            >
              <div className="flex justify-between gap-3">
                <h3 className="text-lg font-medium">{l.title}</h3>
                <span className="text-xs text-[#0b5c4c]">
                  {l.status} · {l.is_active ? uiLabel("available") : uiLabel("paused")}
                </span>
              </div>
              <p className="text-sm text-slate-500">
                {l.category} · {l.city}, {l.country}
              </p>
              <p className="text-sm leading-7 text-slate-600">
                {l.description}
              </p>
              <p className="text-base font-medium">
                {l.price == null
                  ? uiLabel("Request a quote")
                  : new Intl.NumberFormat("en", {
                      style: "currency",
                      currency: l.currency,
                    }).format(l.price) +
                    " · " +
                    l.price_unit}
              </p>
              {l.coupon_code && (
                <p className="text-sm text-[#0b5c4c]">
                  <UiCopy value="Offer code:"/> {l.coupon_code} · {l.offer_terms}
                </p>
              )}
              {l.review_note && (
                <p className="rounded-xl bg-[#f5f8f6] p-3 text-sm text-slate-600">
                  <UiCopy value="Review note:"/> {l.review_note}
                </p>
              )}
              <div className="flex gap-4 border-t border-slate-100 pt-4">
                <button
                  className="text-sm text-[#0b5c4c]"
                  onClick={() => edit(l)}
                >
                  Edit & submit for review
                </button>
                <button
                  className="text-sm text-slate-600"
                  disabled={busy}
                  onClick={() =>
                    void action({
                      action: "toggle",
                      id: l.id,
                      active: !l.is_active,
                    })
                  }
                >
                  {l.is_active ? uiLabel("Pause listing") : uiLabel("Make available")}
                </button>
              </div>
            </article>
          ))}
          {!listings.length && (
            <p className="text-sm text-slate-500">
              <UiCopy value="Add your first service, rate and any offer terms. Nothing is published before review."/>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((lead: any) => (
            <article
              key={lead.id}
              className="portal-panel rounded-2xl border border-slate-200 p-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="text-lg font-medium">{lead.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {listings.find((l: any) => l.id === lead.listing_id)?.title}{" "}
                    · {new Date(lead.created_at).toLocaleString()}
                  </p>
                </div>
                <select
                  aria-label={"Status for enquiry from " + lead.name}
                  value={lead.status}
                  onChange={(e) =>
                    void action({
                      action: "lead-status",
                      id: lead.id,
                      status: e.target.value,
                    })
                  }
                  className="editorial-field !w-auto"
                  disabled={busy}
                >
                  {["new", "contacted", "closed"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <p className="my-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {lead.message}
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-[#0b5c4c]">
                <a href={"mailto:" + lead.email}>{lead.email}</a>
                {lead.phone && <a href={"tel:" + lead.phone}>{lead.phone}</a>}
              </div>
            </article>
          ))}
          {!enquiries.length && (
            <p className="text-sm text-slate-500">
              <UiCopy value="No direct enquiries. Open Service bookings for requests from the public directory."/>
            </p>
          )}
        </div>
      )}
      <EditorialDialog
        open={!!editing}
        onClose={() => !busy && setEditing(null)}
        title={editing?.new ? "Add a partner service" : "Edit partner service"}
        busy={busy}
        wide
      >
        {editing && (
          <form
            key={editing.id || "new"}
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const b = Object.fromEntries(new FormData(e.currentTarget));
                await responseJson(
                  await fetch("/api/partners", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      ...b,
                      country,
                      action: "save-listing",
                      id: editing.id,
                      businessId: business.id,
                      offer_expires_at: b.offer_expires_at
                        ? new Date(
                            String(b.offer_expires_at) + "T23:59:59Z",
                          ).toISOString()
                        : null,
                    }),
                  }),
                );
                setEditing(null);
                setNotice(
                  "Service saved for admin review. An edited listing is hidden until reviewed again.",
                );
                await reload();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                <UiCopy value="Service title"/>
                <input
                  required
                  name="title"
                  minLength={3}
                  maxLength={160}
                  defaultValue={editing.title || ""}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                <UiCopy value="Category"/>
                <select
                  name="category"
                  defaultValue={business.service_type}
                  className="editorial-field mt-2"
                >
                  {[business.service_type as string].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <UiCopy value="City / service area"/>
                <input
                  required
                  name="city"
                  maxLength={160}
                  defaultValue={editing.city || business.city}
                  className="editorial-field mt-2"
                />
              </label>
              <div className="space-y-2 text-sm">
                <UiCopy value="Service country"/>
                <CountrySelect value={country} onChange={setCountry} />
              </div>
            </div>
            <label className="block text-sm">
              Description, inclusions & exclusions
              <textarea
                required
                name="description"
                minLength={20}
                maxLength={2000}
                rows={4}
                defaultValue={editing.description || ""}
                className="editorial-field mt-2"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm">
                <UiCopy value="Rate"/>{" "}
                <span className="text-slate-500"><UiCopy value="(leave blank for quote)"/></span>
                <input
                  name="price"
                  type="number"
                  min={0}
                  step="0.01"
                  defaultValue={editing.price ?? ""}
                  className="editorial-field mt-2"
                />
              </label>
              <label className="text-sm">
                <UiCopy value="Rate currency"/>
                <select
                  name="currency"
                  defaultValue={editing.currency || "INR"}
                  className="editorial-field mt-2"
                >
                  {SERVICE_CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <UiCopy value="Rate unit"/>
                <input
                  name="price_unit"
                  maxLength={60}
                  defaultValue={editing.price_unit || "per service"}
                  placeholder={uiLabel("per trip / per night")}
                  className="editorial-field mt-2"
                />
              </label>
            </div>
            <label className="block text-sm">
              <UiCopy value="External booking page"/>{" "}
              <span className="text-slate-500"><UiCopy value="(optional, HTTPS)"/></span>
              <input
                name="booking_url"
                type="url"
                defaultValue={editing.booking_url || ""}
                className="editorial-field mt-2"
              />
            </label>
            <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
              <legend className="px-2 text-sm font-medium">
                <UiCopy value="Optional partner offer"/>
              </legend>
              <p className="text-xs leading-6 text-slate-500">
                <UiCopy value="Only submit an offer you are authorized to provide. Include eligibility, exclusions, booking channel and expiry. Offer publication requires admin approval."/>
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm">
                  <UiCopy value="Coupon code"/>
                  <input
                    name="coupon_code"
                    maxLength={50}
                    defaultValue={editing.coupon_code || ""}
                    className="editorial-field mt-2"
                  />
                </label>
                <label className="text-sm">
                  <UiCopy value="Valid through (UTC date)"/>
                  <input
                    name="offer_expires_at"
                    type="date"
                    defaultValue={editing.offer_expires_at?.slice(0, 10) || ""}
                    className="editorial-field mt-2"
                  />
                </label>
              </div>
              <label className="block text-sm">
                <UiCopy value="Offer terms"/>
                <textarea
                  name="offer_terms"
                  maxLength={1000}
                  rows={3}
                  defaultValue={editing.offer_terms || ""}
                  className="editorial-field mt-2"
                />
              </label>
            </fieldset>
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700"
              >
                {error}
              </FeedbackMessage>
            )}
            <button className="editorial-button w-full" disabled={busy}>
              {busy ? uiLabel("Saving…") : "Save & submit for review"}
            </button>
          </form>
        )}
      </EditorialDialog>
    </section>
  );
}
