import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import { ArrowUpRight, FileText, HeartHandshake, ShieldCheck } from "@/components/ui-icons";
import { SmartMedicalImage } from "./smart-image";
import { LandingInquiryButton } from "./landing-actions";
import { WhatsAppContact } from "./care-contact";

export function AboutPreview() {
  return <section className="landing-section about-preview" id="about-medbridge" aria-labelledby="about-preview-heading">
    <div className="container-custom about-preview-grid">
      <div><p className="landing-eyebrow"><UiCopy value="About MedBridge"/></p><h2 className="landing-title" id="about-preview-heading"><UiCopy value="People behind"/><br /><UiCopy value="a clearer path to care."/></h2><p className="care-copy"><UiCopy value="An overseas care journey brings more than a medical decision. We help keep your hospital choices, documents and conversations connected, from the first question to life back home."/></p><Link className="landing-button-secondary" href="/about-us"><UiCopy value="Get to know MedBridge"/> <ArrowUpRight size={16} /></Link></div>
      <div className="about-preview-visual"><SmartMedicalImage src="/images/about-medbridge.webp" fallbackSrc="/images/hero-consultation.webp" alt="An organised care coordination workspace for planning, records and continuing support" entityType="scene" aspectRatio="4/3" /><div className="about-preview-note"><HeartHandshake size={24} /><p><UiCopy value="Your choices."/><br /><strong><UiCopy value="A team to help you organise them."/></strong></p></div></div>
    </div>
  </section>;
}

export function CareContactPanel({ topic = "Care planning" }: { topic?: string }) {
  return <section className="care-contact-panel"><div><p className="landing-eyebrow"><UiCopy value="A conversation is a good place to start"/></p><h2><UiCopy value="Tell us what support you need."/></h2><p><UiCopy value="Share your question securely in a care enquiry. Your coordinator confirms scope, availability and any separate fees."/></p></div><div className="care-contact-actions"><LandingInquiryButton procedure={topic}>Request care support</LandingInquiryButton><WhatsAppContact /></div></section>;
}

export function CarePrinciples() {
  return <div className="care-principles">{[
    { icon: ShieldCheck, title: "Your decision stays yours", text: "Compare published hospital details and itemised quotes. Ask questions before accepting a plan." },
    { icon: FileText, title: "One place for the details", text: "Keep reports, care-team messages and appointment information connected in your workspace." },
    { icon: HeartHandshake, title: "Support after the trip", text: "Retain records, share recovery updates and reconnect with your care team after returning home." },
  ].map(({icon: Icon, title, text})=><article key={title}><span className="care-icon-well"><Icon size={20} strokeWidth={1.35} /></span><h3>{title}</h3><p>{text}</p></article>)}</div>;
}
