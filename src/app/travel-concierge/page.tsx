import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";
import Link from "@/components/workspace-link";
import { SmartMedicalImage } from "@/components/smart-image";
import { QuoteButton } from "@/components/provider-detail";
export const metadata = { title: "Travel concierge | MedBridge India" };
export default function Page() {
  return (
    <div className="editorial-page">
      <header className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="editorial-eyebrow"><UiCopy value="Care beyond the hospital"/></p>
          <PageHeading className="editorial-title">
            A simpler arrival.
            <br />A supported stay.
          </PageHeading>
          <p className="my-6 max-w-lg text-slate-500">
            <UiCopy value="Plan airport transfers, interpretation and accommodation around your treatment."/>
          </p>
          <QuoteButton>Request concierge support <ActionArrow /></QuoteButton>
        </div>
        <SmartMedicalImage
          src="/images/concierge-arrival.webp"
          alt="A calm arrival and care coordination setting"
          entityType="scene"
          aspectRatio="16/10"
          wrapperClassName="rounded-2xl"
          priority
        />
      </header>
      <section className="mt-16 grid divide-y divide-slate-200/80 border-y border-slate-200/80 md:grid-cols-3 md:divide-x md:divide-y-0">
        {[
          [
            "01",
            "Prepare",
            "Confirm your hospital plan and visa documents.",
            "/medical-visa",
            "Visa checklist",
          ],
          [
            "02",
            "Arrive",
            "Find flights and stays near your care team.",
            "/book-flights",
            "Flights & stays",
          ],
          [
            "03",
            "Stay connected",
            "Follow documents, quotes and care milestones.",
            "/patient/cases",
            "Track your case",
          ],
        ].map(([n, title, copy, url, label]) => (
          <article key={n} className="px-6 py-8 first:pl-0">
            <span className="text-xs text-slate-400">{n}</span>
            <h2 className="mt-4 text-2xl font-medium">{title}</h2>
            <p className="my-4 text-sm text-slate-500">{copy}</p>
            <Link href={url} className="text-sm text-[#0B5C4C]">
              {label} <ActionArrow />
            </Link>
          </article>
        ))}
      </section>
      <p className="mt-8 text-xs text-slate-500">
        <UiCopy value="Services and charges are confirmed in your care plan. Third-party bookings follow the provider’s terms."/>
      </p>
    </div>
  );
}
