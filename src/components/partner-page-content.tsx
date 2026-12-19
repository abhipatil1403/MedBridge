"use client";
import { PartnerPreview, QuotePreview, FlightPreview, RidePreview, StayPreview, LanguagePreview, RecoveryPreview } from "./partner-preview";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, CarFront, Plane, BedDouble, Languages, HeartHandshake, ShieldCheck, Tag, MessagesSquare, ArrowUpRight } from "@/components/ui-icons";
import { PageHeading } from "./page-heading";
import { EditorialDialog } from "./editorial-dialog";
import { PARTNER_TYPES } from "@/lib/partner-marketplace";
import { PartnerApplication } from "./partner-application";
import { PublicPartnerServices } from "./public-partner-services";

const services = [
  [Building2, "Hospital care", "Hospital", QuotePreview, "Show patients your facilities and the treatments you offer."],
  [Plane, "Travel", "Travel agent", FlightPreview, "Help families plan flights and transfers around hospital visits."],
  [CarFront, "Transport", "Transport", RidePreview, "Offer airport pickups and rides to appointments."],
  [BedDouble, "Accommodation", "Accommodation", StayPreview, "List accessible rooms close to hospitals for patients and families."],
  [Languages, "Interpretation", "Interpretation", LanguagePreview, "Help patients speak with their care team in their own language."],
  [HeartHandshake, "Recovery", "Rehabilitation", RecoveryPreview, "Offer rehabilitation and follow-up support after discharge."],
] as const;

const steps = [
  [ShieldCheck,"Business review","Our team checks your details and credentials."],
  [Tag,"Service listings","Add rates or offer a quote. We review listings before publication."],
  [MessagesSquare,"Patient enquiries","Reply to requests in your partner dashboard."],
] as const;

export function PartnerPageContent({profile,business,listings}:{profile:any;business:any;listings:any[]}) {
  const [category,setCategory]=useState("Hospital");
  const selected = services.find(s=>s[2]===category) ??
    services[category==="Travel platform"?1:category==="Care coordination"?5:0];
  const Preview = selected[3];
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

  return <div className="partner-page editorial-page">
    <section className="partner-hero" aria-label="Partner with MedBridge">
      <header>
        <p className="editorial-eyebrow">Partner with MedBridge</p>
        <PageHeading className="editorial-title">Grow your business.<br />Support better care.</PageHeading>
        <fieldset className="partner-choices">
          <legend>Choose a service to try the workspace</legend>
          <div>{services.map(([Icon,label,value])=>(
            <button type="button" key={value} aria-pressed={selected[2]===value && category!=="Other services"}
              onClick={()=>setCategory(value)}>
              <Icon size={22} strokeWidth={1.4} aria-hidden="true"/>{label}
            </button>
          ))}</div>
        </fieldset>
        <p className="partner-example" aria-live="polite">{category==="Other services"?"Tell us how your service supports patients travelling to India.":selected[4]}</p>
        <div className="partner-hero-actions">
          {business ? <Link href="/partner/services" className="editorial-button">Open partner dashboard <ArrowUpRight size={16}/></Link> :
            <button type="button" className="editorial-button" aria-haspopup="dialog"
              onClick={() => setApplying(true)}>
              Apply as a partner <ArrowUpRight size={16}/>
            </button>}
          {listings.length > 0 && <a href="#partner-services" className="partner-text-link">Browse services</a>}
          {profile?.role === "admin" && <Link href="/admin/partners" className="partner-text-link">Review partners</Link>}
        </div>
      </header>
      <PartnerPreview title={selected[1]}>
        <Preview />
      </PartnerPreview>
    </section>

    <section className="partner-onboarding" id="how-partnership-works" aria-labelledby="partner-process-title">
      <div>
        <p className="editorial-eyebrow">How it works</p>
        <h2 id="partner-process-title">From application to first enquiry</h2>
      </div>
      <ol>{steps.map(([Icon,title,copy])=><li key={title}>
        <Icon size={21} aria-hidden="true"/><div><h3>{title}</h3><p>{copy}</p></div>
      </li>)}</ol>
    </section>

    {business ? <section id="partner-apply" className="partner-existing-account">
      <div><h2>{business.name}</h2><p>Application status · {business.status}</p></div>
      <Link href="/partner/services" className="editorial-button">Manage services <ArrowUpRight size={16}/></Link>
    </section> :
      <EditorialDialog
        open={applying}
        drawer
        keepMounted
        widthClass="max-w-2xl"
        title={category + " partner application"}
        onClose={() => {
          setApplying(false);
          if (["#apply","#partner-apply"].includes(location.hash)) {
            window.history.replaceState(window.history.state, "", location.pathname + location.search);
          }
        }}
      >
        <PartnerApplication profile={profile} category={category} onCategoryChange={setCategory}/>
      </EditorialDialog>}
    {listings.length > 0 && <PublicPartnerServices listings={listings} profile={profile}/>}
  </div>;
}
