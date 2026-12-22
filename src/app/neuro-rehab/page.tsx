import {UiCopy} from "@/components/ui-copy";
import { CareContactPanel } from "@/components/care-editorial";
import { LandingInquiryButton } from "@/components/landing-actions";
import { PageHeading } from "@/components/page-heading";
import { SmartMedicalImage } from "@/components/smart-image";
import Link from "@/components/workspace-link";

export const metadata = {
  title: "Neurorehabilitation in India",
  description: "Request a rehabilitation plan after a stroke, brain injury or spinal injury. Compare provider availability, session costs and follow-up options.",
};

const goals = [
  ["Movement and balance", "Getting out of a chair, walking across a room or climbing the steps at home.", "Physiotherapy"],
  ["Everyday independence", "Getting dressed, holding cutlery or using a phone with less assistance.", "Occupational therapy"],
  ["Speech and communication", "Finding words, following a conversation or expressing needs to family members.", "Speech and language therapy"],
];

export default function NeuroRehabPage() {
  return (
    <div className="editorial-page care-editorial-page">
      <header className="care-editorial-hero">
        <div>
          <p className="editorial-eyebrow"><UiCopy value="Neurorehabilitation in India"/></p>
          <PageHeading className="editorial-title">What would you like to do again?</PageHeading>
          <p className="care-copy">
            <UiCopy value="After a stroke, brain injury or spinal injury, tell us which daily tasks matter most to you. We can help you find rehabilitation providers and plan follow-up care for your return home."/>
          </p>
          <LandingInquiryButton procedure="Neurorehabilitation">Request a rehabilitation plan</LandingInquiryButton>
        </div>
        <SmartMedicalImage src="/images/neuro-rehab-hero.webp" alt="Mobility support during neurological rehabilitation"
          entityType="scene" aspectRatio="4/3" wrapperClassName="rounded-3xl" />
      </header>

      <section>
        <p className="landing-eyebrow"><UiCopy value="Your priorities"/></p>
        <h2><UiCopy value="Start with an everyday goal"/></h2>
        <div className="care-process-grid">
          {goals.map(([title, example, therapy]) => (
            <article key={title}>
              <span>{therapy}</span>
              <h3>{title}</h3>
              <p>{example}</p>
              <LandingInquiryButton secondary procedure={`Neurorehabilitation – ${therapy}`}>
                Ask about this therapy
              </LandingInquiryButton>
            </article>
          ))}
        </div>
      </section>

      <section className="care-scope-panel">
        <h2><UiCopy value="What to expect before you book"/></h2>
        <p><UiCopy value="Share your goals, preferred city and dates in the enquiry form. If you have a discharge summary or a referral, share it through your secure case workspace."/></p>
        <p><UiCopy value="Your treating team advises which therapies are suitable. Ask your coordinator to confirm the provider, number of sessions, accessibility arrangements and itemised fees before you travel."/></p>
        <p><UiCopy value="Already have a case?"/> <Link href="/patient/cases"><UiCopy value="Open My Cases"/></Link><UiCopy value=", select your case and choose Recovery to send a check-in. You can also"/> <Link href="/recovery-packages"><UiCopy value="explore other recovery plans"/></Link>.</p>
      </section>
      <CareContactPanel topic="Neurorehabilitation" />
    </div>
  );
}
