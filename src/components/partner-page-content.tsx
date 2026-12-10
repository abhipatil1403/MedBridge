import Link from "next/link";
import { Building2, CarFront, Plane, BedDouble, Languages, HeartHandshake, ShieldCheck, Tag, MessagesSquare, ArrowUpRight, Check } from "@/components/ui-icons";
import { PageHeading } from "./page-heading";
import { PartnerApplication } from "./partner-application";
import { PublicPartnerServices } from "./public-partner-services";

const services = [
  [Building2, "Hospital care", "Hospitals & clinical services"],
  [Plane, "Travel", "Agents & booking platforms"],
  [CarFront, "Local transport", "Airport & city journeys"],
  [BedDouble, "Accommodation", "Stays near the care team"],
  [Languages, "Interpretation", "Support across languages"],
  [HeartHandshake, "Recovery support", "Rehabilitation & coordination"],
] as const;
const steps = [
  ["Introduce your business", "Share your services, service area and credentials."],
  ["Complete a review", "An administrator checks your business application."],
  ["Prepare your listings", "Add rates, booking links and agreed offer terms for review."],
  ["Manage enquiries", "Follow up on consented requests in your partner workspace."],
] as const;

export function PartnerPageContent({ profile, business, listings }: { profile: any; business: any; listings: any[] }) {
  return (
    <div className="partner-page editorial-page">
      <section className="partner-hero" aria-label="Partner with MedBridge">
        <header>
          <p className="editorial-eyebrow">Partner with MedBridge</p>
          <PageHeading className="editorial-title">
            Be part of a patient’s care journey.
          </PageHeading>
          <p className="partner-hero-intro">
            From hospital care to the journey home, good services make a difference.
            Bring yours to MedBridge with a reviewed listing and a workspace of your own.
          </p>
          <div className="partner-hero-actions">
            <a href="#partner-apply" className="editorial-button">{business ? "Manage your partnership" : "Become a partner"} <ArrowUpRight size={16} /></a>
            <a href="#how-partnership-works" className="partner-text-link">See how it works <span aria-hidden="true">↓</span></a>
          </div>
          <ul className="partner-hero-assurances">
            <li><ShieldCheck size={16} /> Business review</li>
            <li><Tag size={16} /> Clear rates & terms</li>
            <li><MessagesSquare size={16} /> Enquiry management</li>
          </ul>
        </header>
        <aside className="partner-network" aria-label="Partner service categories">
          <div className="partner-network-heading"><span className="partner-network-mark"><HeartHandshake size={24} strokeWidth={1.4} /></span><div><p>Care connects us.</p><span>Find your place in the journey.</span></div></div>
          <ul>
            {services.map(([Icon, name, description]) => (
              <li key={name}><Icon size={24} strokeWidth={1.4} aria-hidden="true" /><div><strong>{name}</strong><span>{description}</span></div></li>
            ))}
          </ul>
          <p className="partner-network-note">For service providers who want to support people planning care in India.</p>
        </aside>
      </section>

      <section className="partner-process" id="how-partnership-works" aria-labelledby="partner-process-title">
        <div className="partner-section-heading"><div><p className="editorial-eyebrow">From application to enquiries</p><h2 id="partner-process-title">A clear route to getting listed.</h2></div><a href="#partner-services" className="partner-text-link">Explore published services <ArrowUpRight size={16} /></a></div>
        <ol>{steps.map(([title, description], index) => <li key={title}><span className="partner-step-number">0{index + 1}</span><h3>{title}</h3><p>{description}</p></li>)}</ol>
      </section>

      <section className="partner-onboarding" aria-labelledby="partner-apply-title">
        <div className="partner-apply-guide">
          <p className="editorial-eyebrow">Your partner workspace</p>
          <h2 id="partner-apply-title">Your services.<br />Your details, kept together.</h2>
          <p>Build a clear picture of what you offer, then manage the conversation from one place.</p>
          <ul>
            {[
              ["Present your services", "Describe your service, coverage and how customers can book."],
              ["Set out rates and offers", "Publish a rate or request-a-quote option. Include the terms of any agreed coupon."],
              ["Follow each enquiry", "Receive consented requests, reply and keep their status up to date."],
            ].map(([title, description]) => <li key={title}><Check size={18} /><div><h3>{title}</h3><p>{description}</p></div></li>)}
          </ul>
          <div className="partner-review-note"><ShieldCheck size={20} /><p>Business approval and listing approval are separate checks. New listings and updates are reviewed before publication.</p></div>
          <p className="partner-commercial-note">Commercial terms are agreed individually. A listing does not imply an API integration or a partnership with another brand. Offers appear only when submitted with terms and approved.</p>
        </div>
        <div className="partner-application-panel" id="partner-apply">
          {business ? (
            <section className="partner-existing-account">
              <p className="editorial-eyebrow">Your registered business</p>
              <h2>{business.name}</h2>
              <span className="partner-business-status">Application: {business.status}</span>
              <p>Manage your services, rates, offers and customer enquiries from your partner dashboard.</p>
              <Link href="/partner/services" className="editorial-button">Open partner dashboard <ArrowUpRight size={16} /></Link>
            </section>
          ) : <PartnerApplication profile={profile} />}
        </div>
      </section>
      <PublicPartnerServices listings={listings} profile={profile} />
    </div>
  );
}
