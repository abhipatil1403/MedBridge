import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import Link from "@/components/workspace-link";
import { PageHeading } from "@/components/page-heading";
import { SmartMedicalImage } from "@/components/smart-image";
import { CareContactPanel, CarePrinciples } from "@/components/care-editorial";
export const metadata = { title: "About us | MedBridge India", description: "How MedBridge connects hospital choices, care coordination and continuing recovery support." };
export default function AboutPage() {
  return <div className="editorial-page care-editorial-page">
    <header className="care-editorial-hero"><div><p className="editorial-eyebrow"><UiCopy value="About MedBridge India"/></p><PageHeading className="editorial-title">A clearer journey.<br />A lasting connection.</PageHeading><p className="care-copy"><UiCopy value="We help people planning care in India organise the choices and practical details around treatment. The aim is simple: understand the next step, know who to ask, and keep your care records close."/></p></div><SmartMedicalImage src="/images/hero-consultation.webp" alt="A patient and companion discussing care with a doctor" entityType="scene" aspectRatio="4/3" wrapperClassName="rounded-3xl" /></header>
    <nav className="care-anchor-nav" aria-label="About MedBridge"><a href="#our-purpose"><UiCopy value="Our purpose"/></a><a href="#how-we-help"><UiCopy value="How we help"/></a><a href="#our-responsibility"><UiCopy value="Our responsibility"/></a></nav>
    <section id="our-purpose"><p className="landing-eyebrow"><UiCopy value="Our purpose"/></p><h2><UiCopy value="Make room for an informed decision."/></h2><p className="care-copy"><UiCopy value="Planning care abroad can mean scattered reports, unfamiliar hospitals, different timezones and travel arrangements. MedBridge brings those conversations into a shared care workspace, so you can compare options and ask the treating team the questions that matter to you."/></p><CarePrinciples /></section>
    <section id="how-we-help"><p className="landing-eyebrow"><UiCopy value="Before, during and after your visit"/></p><h2><UiCopy value="Help with the journey around your care."/></h2><div className="care-process-grid">{[
      ["01", "Understand your options", "Browse hospitals and specialists, request itemised quotes or a second opinion, and keep the records you choose to share together.", "/hospitals", "Explore hospitals"],
      ["02", "Coordinate the practical details", "Track consultation times in your timezone and request hospital invitation, travel or local partner coordination.", "/medical-visa", "Prepare for travel"],
      ["03", "Stay connected at home", "Retain your case records, send recovery check-ins and request further consultations through your care workspace.", "/recovery-packages", "Explore recovery support"],
    ].map(([n,t,p,href,label])=><article key={n}><span>{n}</span><h3>{t}</h3><p>{p}</p><Link href={href}>{label} <ActionArrow /></Link></article>)}</div></section>
    <section id="our-responsibility" className="care-scope-panel"><h2><UiCopy value="Clear responsibilities build trust."/></h2><p><UiCopy value="MedBridge coordinates care requests. Your hospital and specialist confirm clinical advice, eligibility, treatment and final charges. A listing is not a clinical endorsement. Any provider service, rehabilitation, travel arrangement or new consultation needs an agreed scope and fees."/></p><p><UiCopy value="Your personal vault and shared case records have different access and retention rules. Read our"/> <Link href="/privacy-policy"><UiCopy value="privacy notice"/></Link> <UiCopy value="and"/> <Link href="/medical-disclaimer"><UiCopy value="medical disclaimer"/></Link>. We publish verified team and credential details when available; we do not claim unverified certifications or outcomes.</p></section><CareContactPanel />
  </div>;
}
