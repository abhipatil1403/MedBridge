"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useState,useEffect } from "react";
import Link from "next/link";
import { Building2, Tag, ExternalLink } from "@/components/ui-icons";
import { EditorialDialog } from "./editorial-dialog";
import { responseJson } from "@/lib/http-response";
import { PARTNER_TYPES } from "@/lib/partner-marketplace";
export function PublicPartnerServices({
  listings,
  profile,
}: {
  listings: any[];
  profile?: any;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [query, setQuery] = useState(""),
    [type, setType] = useState(""),
    [selected, setSelected] = useState<any>(null),
    [message, setMessage] = useState(""),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [journey,link]=useState("");
  useEffect(()=>{
    if(profile?.role!=="patient")return;
    const params=new URLSearchParams(location.search);
    const service=listings.find(l=>l.id===params.get("service"));
    if(!service)return;
    const units=params.get("units");
    setSelected(service);
    if(units&&/^[1-9][0-9]{0,2}$/.test(units))setMessage("Please confirm availability and pricing for "+units+" × "+service.title+".");
    const key=sessionStorage.getItem("package-case");
    if(profile.cases?.some((c:any)=>c.id===key))link(key||"");
    sessionStorage.removeItem("package-case");
    history.replaceState(history.state,"",location.pathname+"#partner-services");
  },[profile,listings]);
  const shown = listings.filter(
    (l) =>
      (!type || l.category === type) &&
      [l.title, l.description, l.city, l.country, l.business?.name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <section id="partner-services" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="editorial-eyebrow"><UiCopy value="Published partner services"/></p>
          <h2 className="landing-title"><UiCopy value="Find a service"/></h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-500">
            <UiCopy value="Partners confirm availability, final rates and bookings."/>
          </p>
        </div>
        <span className="text-sm text-slate-500">
          {shown.length} <UiCopy value="published services"/>
        </span>
      </div>
      {listings.length > 0 && <div className="grid gap-4 sm:grid-cols-[1fr_240px]">
        <input
          aria-label={uiLabel("Search partner services")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={uiLabel("Search service, business or city")}
          className="editorial-field"
        />
        <select
          aria-label={uiLabel("Service type")}
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="editorial-field"
        >
          <option value="">All service types</option>
          {PARTNER_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>}
      {notice && (
        <FeedbackMessage role="status" className="text-sm text-[#0b5c4c]">
          {notice}
        </FeedbackMessage>
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((l) => {
          const offer =
            l.coupon_code &&
            l.offer_expires_at &&
            Date.parse(l.offer_expires_at) > Date.now();
          return (
            <article
              key={l.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
            >
              <Building2 size={24} className="mb-5 text-[#0b5c4c]" />
              <p className="text-xs text-[#0b5c4c]">
                {l.business?.name} · {l.category}
              </p>
              <h3 className="mt-2 text-xl font-medium">{l.title}</h3>
              {l.feedback && <p className="text-sm text-[#0b5c4c]">{l.feedback.rating}/5 · {l.feedback.reviews} <UiCopy value="verified booking ratings"/></p>}
              <p className="mt-2 text-sm text-slate-500">
                {l.city} · {l.country}
              </p>
              <p className="my-4 text-sm leading-7 text-slate-600">
                {l.description}
              </p>
              <p className="font-medium">
                {l.price == null
                  ? uiLabel("Request a quote")
                  : new Intl.NumberFormat("en", {
                      style: "currency",
                      currency: l.currency,
                    }).format(l.price) +
                    " · " +
                    l.price_unit}
              </p>
              {offer && (
                <div className="mt-4 space-y-2 rounded-xl bg-[#f2f6f3] p-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-[#0b5c4c]">
                    <Tag size={16} />
                    {l.coupon_code}
                  </p>
                  <p className="text-xs leading-6 text-slate-600">
                    {l.offer_terms}
                  </p>
                  <p className="text-xs text-slate-500">
                    <UiCopy value="Valid until"/>{" "}
                    {new Date(l.offer_expires_at).toLocaleDateString()}
                  </p>
                  <button
                    className="text-xs text-[#0b5c4c] underline"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(l.coupon_code)
                        .then(() =>
                          setNotice(
                            "Offer code copied. Check the partner's terms before booking.",
                          ),
                        )
                        .catch(() =>
                          setNotice("Copy this offer code: " + l.coupon_code),
                        );
                    }}
                  >
                    <UiCopy value="Copy offer code"/>
                  </button>
                </div>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
                <button
                  className="editorial-button"
                  onClick={() => {
                    link("");setSelected(l);
                    setMessage("");
                    setConsent(false);
                    setError("");
                  }}
                >
                  <UiCopy value="Request service"/>
                </button>
                {l.booking_url && (
                  <a
                    href={l.booking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-[#0b5c4c]"
                  >
                    <UiCopy value="Partner website"/> <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!shown.length && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-[#f5f8f6] p-8">
          <h3 className="text-lg font-medium">
            {listings.length
              ? uiLabel("No matching services")
              : uiLabel("The partner directory is growing.")}
          </h3>
          <p className="mt-2 text-sm leading-7 text-slate-500">
            {listings.length
              ? uiLabel("Try another category, business name or city.")
              : uiLabel("Services will appear here after review.")}
          </p>
        </div>
      )}
      <EditorialDialog
        open={!!selected}
        onClose={() => !busy && setSelected(null)}
        title="Request this partner service"
        busy={busy}
      >
        {profile?.role === "patient" ? (
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                await responseJson(
                  await fetch("/api/workspace", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "create",
                      section: "services",
                      kind: "partner_order",
                      caseId: new FormData(e.currentTarget).get("journey") || undefined,
                      title: "Service request",
                      description: message,
                      data: { listingId: selected.id },
                      consent,
                    }),
                  }),
                );
                setSelected(null);
                setNotice(
                  "Your service request is saved. Follow the partner quote, acceptance and delivery in Service bookings in your care workspace.",
                );
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p className="text-sm text-slate-500">
              {selected?.title} · {selected?.business?.name}
            </p>
            <label className="block text-sm">
              {profile?.cases?.length>0 && <select aria-label={uiLabel("Link to care journey")} className="editorial-field mb-4" name="journey" defaultValue={journey}>
                <option value="">No linked case</option>
                {profile.cases.map((c:any)=><option key={c.id} value={c.id}>{c.case_number}</option>)}
              </select>}
              <UiCopy value="What service do you need?"/>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="editorial-field mt-2"
                placeholder={uiLabel("Share your dates, pickup area, language or other service details. Avoid including medical reports here.")}
              />
            </label>
            <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1"
              />
              <UiCopy value="I agree to share my name, account email, phone number and this enquiry with"/> {selected?.business?.name} <UiCopy value="so they can respond. No medical reports are shared."/>
            </label>
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700"
              >
                {error}
              </FeedbackMessage>
            )}
            <button className="editorial-button w-full" disabled={busy}>
              {busy ? uiLabel("Sending enquiry…") : uiLabel("Send service enquiry")}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-7 text-slate-600">
              <UiCopy value="Use your patient account to send a private service enquiry and choose which contact details are shared with the partner."/>
            </p>
            <Link
              href="/login?next=/partner-with-us%23partner-services"
              className="editorial-button"
            >
              <UiCopy value="Sign in to request a service"/>
            </Link>
          </div>
        )}
      </EditorialDialog>
    </section>
  );
}
