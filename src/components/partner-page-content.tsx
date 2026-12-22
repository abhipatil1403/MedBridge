"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, CarFront, Plane, BedDouble, Languages, HeartHandshake, ShieldCheck, Tag, MessagesSquare, ArrowUpRight } from "@/components/ui-icons";
import { PageHeading } from "./page-heading";
import { EditorialDialog } from "./editorial-dialog";
import { PARTNER_TYPES } from "@/lib/partner-marketplace";
import { PartnerApplication } from "./partner-application";
import { PublicPartnerServices } from "./public-partner-services";

const services = [
  [Building2, "Hospital care", "Hospital", "Show patients your facilities and the treatments you offer."],
  [Plane, "Travel", "Travel agent", "Help families plan flights and transfers around hospital visits."],
  [CarFront, "Transport", "Transport", "Offer airport pickups and rides to appointments."],
  [BedDouble, "Accommodation", "Accommodation", "List accessible rooms close to hospitals for patients and families."],
  [Languages, "Interpretation", "Interpretation", "Help patients speak with their care team in their own language."],
  [HeartHandshake, "Recovery", "Rehabilitation", "Offer rehabilitation and follow-up support after discharge."],
] as const;

const offerings: Record<string, string[]> = {
  Hospital: ["Specialist consultations", "Diagnostic testing", "Inpatient treatment", "Second opinions"],
  "Travel agent": ["Flight reservations", "Flexible rebooking", "Travel documentation", "Companion travel"],
  "Travel platform": ["Flight search", "Hotel reservations", "Itinerary management", "Booking support"],
  Transport: ["Airport transfers", "Hospital visits", "Wheelchair-accessible rides", "Intercity transfers"],
  Accommodation: ["Short stays", "Extended stays", "Accessible rooms", "Family accommodation"],
  Interpretation: ["In-person interpretation", "Video interpretation", "Telephone interpretation", "Document translation"],
  Rehabilitation: ["Physiotherapy", "Occupational therapy", "Speech therapy", "Home visits"],
  "Care coordination": ["Appointment planning", "Discharge coordination", "Home support", "Follow-up scheduling"],
  "Other services": ["Patient assistance", "Family support", "Local logistics", "Remote support"],
};

const steps = [
  [ShieldCheck,"Business review","Our team checks your details and credentials."],
  [Tag,"Service listings","Add rates or offer a quote. We review listings before publication."],
  [MessagesSquare,"Patient enquiries","Reply to requests in your partner dashboard."],
] as const;

export function PartnerPageContent({profile,business,listings}:{profile:any;business:any;listings:any[]}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [category,setCategory]=useState("Hospital");
  const selected = services.find(s=>s[2]===category) ??
    services[category==="Travel platform"?1:category==="Care coordination"?5:0];
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const description = drafts[category] ?? "";
  const updateDescription = (value: string) =>
    setDrafts(previous => ({ ...previous, [category]: value }));
  const lines = description.split("\n");
  const choices = offerings[category] ?? [];
  const count = choices.filter(item => lines.includes(item)).length;
  const [applying, setApplying] = useState(false);
  useEffect(()=>{
    const reveal = () => {
      if (["#apply","#partner-apply"].includes(location.hash)) {
        const service = new URLSearchParams(location.search).get("service");
        if (service && PARTNER_TYPES.some(type => type === service)) setCategory(service);
        setApplying(true);
      }
    };
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[]);

  if (profile?.role === "admin") return <div className="partner-page editorial-page">
    <section className="partner-existing-account">
      <div><PageHeading className="text-2xl">Partner management</PageHeading>
        <p><UiCopy value="Review applications, verify hospital links and publish approved services."/></p></div>
      <Link href="/admin/partners" className="editorial-button"><UiCopy value="Review partners"/> <ArrowUpRight size={16}/></Link>
    </section>
    {listings.length > 0 && <PublicPartnerServices listings={listings} profile={profile}/>}
  </div>;
  return <div className="partner-page editorial-page">
    {!business && <section className="partner-hero" aria-label={uiLabel("Partner with MedBridge")}>
      <header>
        <p className="editorial-eyebrow"><UiCopy value="Partner with MedBridge"/></p>
        <PageHeading className="editorial-title">Grow your business.<br />Support better care.</PageHeading>
        <fieldset className="partner-choices">
          <legend><UiCopy value="Which field do you work in?"/></legend>
          <div>{services.map(([Icon,label,value])=>(
            <button type="button" key={value} aria-pressed={selected[2]===value && category!=="Other services"}
              onClick={()=>setCategory(value)}>
              <Icon size={22} strokeWidth={1.4} aria-hidden="true"/>{label}
            </button>
          ))}</div>
        </fieldset>
        <p className="partner-example" aria-live="polite">{category==="Other services"?uiLabel("Tell us how your service supports patients travelling to India."):selected[3]}</p>
        <div className="partner-hero-actions">
          {listings.length > 0 && <a href="#partner-services" className="partner-text-link"><UiCopy value="Browse services"/></a>}

        </div>
      </header>
      <section className="partner-builder" aria-labelledby="offer-heading">
        <p className="editorial-eyebrow" aria-live="polite">{category}</p>
        <h2 id="offer-heading"><UiCopy value="What do you offer?"/></h2>
        <p><UiCopy value="Choose any that apply. You can edit the details in your application."/></p>
        <fieldset key={category}>
          <legend className="sr-only"><UiCopy value="Services offered"/></legend>
          {choices.map(item => {
            const checked = lines.includes(item);
            const next = description ? description + "\n" + item : item;
            return <label key={item}>
              <input type="checkbox" checked={checked} disabled={!checked && next.length > 3000}
                onChange={() => updateDescription(checked
                  ? lines.filter(line => line !== item).join("\n")
                  : next)} />
              {item}
            </label>;
          })}
        </fieldset>
        <div className="partner-hero-actions">
          <button type="button" className="editorial-button" aria-haspopup="dialog"
            onClick={() => setApplying(true)}>
            {count ? uiLabel("Continue application") : uiLabel("Apply as a partner")} <ArrowUpRight size={16}/>
          </button>
          <span role="status">{count ? count + " selected" : uiLabel("Optional")}</span>
        </div>
      </section>
    </section>}

    {!business && <section className="partner-onboarding" id="how-partnership-works" aria-labelledby="partner-process-title">
      <div>
        <p className="editorial-eyebrow"><UiCopy value="How it works"/></p>
        <h2 id="partner-process-title"><UiCopy value="From application to first enquiry"/></h2>
      </div>
      <ol>{steps.map(([Icon,title,copy])=><li key={title}>
        <Icon size={21} aria-hidden="true"/><div><h3>{title}</h3><p>{copy}</p></div>
      </li>)}</ol>
    </section>}

    {business ? <section id="partner-apply" className="partner-existing-account">
      <div><h2>{business.name}</h2><p><UiCopy value="Application status ·"/> {business.status}</p></div>
      {listings.length > 0 && <a href="#partner-services" className="partner-text-link"><UiCopy value="Browse services"/></a>}
      <Link href="/partner/services" className="editorial-button"><UiCopy value="Manage services"/> <ArrowUpRight size={16}/></Link>
    </section> :
      <EditorialDialog
        open={applying}
        keepMounted
        widthClass="max-w-2xl"
        title="Partner application"
        onClose={() => {
          setApplying(false);
          if (["#apply","#partner-apply"].includes(location.hash)) {
            window.history.replaceState(window.history.state, "", location.pathname + location.search);
          }
        }}
      >
        <PartnerApplication profile={profile} category={category} onCategoryChange={setCategory}
          description={description} onDescriptionChange={updateDescription}/>
      </EditorialDialog>}
    {listings.length > 0 && <PublicPartnerServices listings={listings} profile={profile}/>}
  </div>;
}
