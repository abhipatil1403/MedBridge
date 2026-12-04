import { TranslatedText } from "@/components/translated-text";
import Link from "@/components/workspace-link";
import {
  Check,
  FileText,
  HeartHandshake,
  Plane,
  FolderHeart,
  Video,
  ShieldCheck,
  MessagesSquare,
  CalendarDays,
} from "lucide-react";
import { LandingInquiryButton, WrittenOpinionPreview } from "./landing-actions";
import { DestinationArtwork, ProcedureArtwork } from "./landing-artwork";
import { PriceDisplay } from "./price-display";
import {
  destinations,
  procedureHighlights,
  type CatalogueCost,
} from "@/data/landing-page";
import type { Doctor } from "@/types/database";
export function CareJourneyPlans() {
  const stages = [
    {
      title: "Plan",
      when: "Before you travel",
      icon: FileText,
      intro: "Understand your options before making a decision.",
      features: [
        "Share reports in your private case workspace",
        "Compare hospitals and itemised estimates",
        "Request a written second opinion",
        "Speak to a specialist by video",
      ],
      action: (
        <Link href="/second-opinion" className="landing-plan-link">
          <TranslatedText text={"Start with a second opinion"} />
        </Link>
      ),
    },
    {
      title: "Treat",
      when: "While you're in India",
      icon: Plane,
      intro: "Keep the practical details together, with your care team.",
      features: [
        "Hospital requests and confirmed appointments",
        "Medical visa invitation coordination",
        "Airport pickup and local partner arrangements",
        "Case messages, quotes and treatment documents",
      ],
      action: (
        <LandingInquiryButton>
          <TranslatedText text={"Plan my care in India"} />
        </LandingInquiryButton>
      ),
    },
    {
      title: "Recover",
      when: "After you return home · lifetime",
      icon: HeartHandshake,
      intro: "Your trip ends. Your connection to care continues.",
      features: [
        "Lifetime access to your care workspace",
        "Recovery check-ins, without a week limit",
        "Ongoing records and care-team conversations",
        "Reconnect for further specialist consultations",
      ],
      action: (
        <Link href="/patient/cases" className="landing-plan-link">
          <TranslatedText text={"Open your recovery workspace"} />
        </Link>
      ),
      highlight: true,
    },
  ];
  return (
    <section
      className="landing-section"
      id="care-plans"
      aria-labelledby="plans-heading"
    >
      <div className="container-custom">
        <div className="landing-section-heading">
          <div>
            <p className="landing-eyebrow">
              <TranslatedText
                text={"Your care, from start to lifelong support"}
              />
            </p>
            <h2 id="plans-heading">
              <TranslatedText text={"Plan with confidence."} />
              <br />
              <TranslatedText
                text={"Treat with clarity. Recover with support."}
              />
            </h2>
          </div>
          <p className="max-w-md text-base text-slate-500 leading-7">
            <TranslatedText
              text={
                "One connected journey, with support that continues after you return home."
              }
            />
          </p>
        </div>
        <div className="landing-plans-grid">
          {stages.map(
            ({
              title,
              when,
              icon: Icon,
              intro,
              features,
              action,
              highlight,
            }) => (
              <article
                key={title}
                className={
                  "landing-plan " + (highlight ? "landing-plan-highlight" : "")
                }
              >
                <div className="flex items-center justify-between gap-4">
                  <Icon size={25} strokeWidth={1.25} />
                  {highlight && (
                    <span className="landing-lifetime-badge">
                      <TranslatedText text={"Lifetime recovery"} />
                    </span>
                  )}
                </div>
                <p className="mt-6 text-sm text-slate-500">
                  <TranslatedText text={when || ""} />{" "}
                </p>
                <h3>
                  <TranslatedText text={title || ""} />{" "}
                </h3>
                <p className="text-base leading-7 text-slate-600">
                  <TranslatedText text={intro || ""} />{" "}
                </p>
                <ul>
                  {features.map((f) => (
                    <li key={f}>
                      <Check size={16} strokeWidth={1.5} />
                      <span>
                        <TranslatedText text={f || ""} />{" "}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-7">{action}</div>
              </article>
            ),
          )}
        </div>
        <div className="landing-plan-scope">
          <p>
            <TranslatedText
              text={
                "Lifetime support covers your workspace, records and recovery communication. Clinical reviews, rehabilitation, travel services and new consultations are arranged with the relevant provider and quoted separately."
              }
            />
          </p>
          <div>
            <span>
              <TranslatedText text={"Need more coordination?"} />
            </span>
            <LandingInquiryButton tier="Assisted" secondary>
              <TranslatedText text={"Ask about Assisted care"} />
            </LandingInquiryButton>
            <LandingInquiryButton tier="Concierge" secondary>
              <TranslatedText text={"Ask about Concierge care"} />
            </LandingInquiryButton>
          </div>
        </div>
      </div>
    </section>
  );
}
export function SecondOpinionSection({ doctors }: { doctors: Doctor[] }) {
  return (
    <section
      className="landing-section landing-soft-section"
      id="second-opinion"
      aria-labelledby="opinion-heading"
    >
      <div className="container-custom grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="landing-eyebrow">
            <TranslatedText text={"A second opinion. A clearer next step."} />
          </p>
          <h2 className="landing-title" id="opinion-heading">
            <TranslatedText text={"Before a big decision,"} />
            <br />
            <TranslatedText text={"make room for another perspective."} />
          </h2>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-600">
            <TranslatedText
              text={
                "Share your existing medical reports with a specialist. Request a written opinion to help you understand the questions to discuss with your treating doctor before deciding whether to travel."
              }
            />
          </p>
          <ul className="landing-service-list">
            {[
              [FileText, "Share the reports you already have"],
              [
                MessagesSquare,
                "Explain your diagnosis, treatment options and questions",
              ],
              [FolderHeart, "Keep the written opinion with your case records"],
            ].map(([Icon, text]: any) => (
              <li key={text}>
                <Icon size={19} strokeWidth={1.3} />
                <TranslatedText text={text || ""} />
              </li>
            ))}
          </ul>
          <Link href="/second-opinion" className="landing-button">
            <TranslatedText text={"Request a written second opinion"} />
          </Link>
          <p className="mt-4 text-sm text-slate-500">
            <TranslatedText
              text={
                "The reviewing specialist confirms what can be assessed from your records."
              }
            />
          </p>
        </div>
        <WrittenOpinionPreview doctors={doctors} />
      </div>
    </section>
  );
}
export function DestinationsSection({
  hospitalCities,
}: {
  hospitalCities: { city: string }[];
}) {
  return (
    <section
      className="landing-section"
      id="destinations"
      aria-labelledby="destinations-heading"
    >
      <div className="container-custom">
        <div className="landing-section-heading">
          <div>
            <p className="landing-eyebrow">
              <TranslatedText text={"Popular destinations in India"} />
            </p>
            <h2 id="destinations-heading">
              <TranslatedText text={"Find the right place"} />
              <br />
              <TranslatedText text={"for your next step."} />
            </h2>
          </div>
          <Link href="/hospitals" className="landing-button-secondary">
            <TranslatedText text={"Explore all hospitals"} />
          </Link>
        </div>
        <div className="landing-destinations-grid">
          {destinations.map((d) => {
            const count = hospitalCities.filter(
              (h) => h.city?.toLowerCase() === d.city.toLowerCase(),
            ).length;
            return (
              <Link
                key={d.slug}
                href={"/hospitals?city=" + encodeURIComponent(d.city)}
                className="landing-destination-card"
              >
                <DestinationArtwork slug={d.slug} name={d.name} />
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-xl font-medium">
                      <TranslatedText text={d.name || ""} />{" "}
                    </h3>
                    <span className="text-sm text-[#0B5C4C]">
                      {count ? `${count} hospitals` : "Explore care"}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    <TranslatedText text={d.caption || ""} />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function ProceduresSection({
  costs,
  activeSlugs,
}: {
  costs: CatalogueCost[];
  activeSlugs?: string[];
}) {
  return (
    <section
      className="landing-section landing-soft-section"
      id="procedures"
      aria-labelledby="procedures-heading"
    >
      <div className="container-custom">
        <div className="landing-section-heading">
          <div>
            <p className="landing-eyebrow">
              <TranslatedText text={"Frequently explored procedures"} />
            </p>
            <h2 id="procedures-heading">
              <TranslatedText text={"Start with the care"} />
              <br />
              <TranslatedText text={"you're looking for."} />
            </h2>
            <p className="mt-4 text-base text-slate-500">
              <TranslatedText
                text={
                  "Explore procedures and compare the estimates in our hospital catalogue."
                }
              />
            </p>
          </div>
          <Link href="/treatments" className="landing-button-secondary">
            <TranslatedText text={"Explore all procedures"} />
          </Link>
        </div>
        <div className="landing-procedures-grid">
          {procedureHighlights(costs)
            .filter((p) => !activeSlugs || activeSlugs.includes(p.slug))
            .map((p) => (
              <Link
                key={p.slug}
                href={p.href}
                className="landing-procedure-card"
              >
                <ProcedureArtwork slug={p.slug} icon={p.icon} />
                <h3>
                  <TranslatedText text={p.name || ""} />{" "}
                </h3>
                <p>
                  {p.fromUsd != null ? (
                    <>
                      <TranslatedText text={"Estimates from"} />{" "}
                      <PriceDisplay amountUsd={p.fromUsd} size="sm" />
                    </>
                  ) : (
                    "Request an estimate"
                  )}
                </p>
              </Link>
            ))}
        </div>
        <p className="mt-5 text-sm text-slate-500">
          <TranslatedText
            text={
              "Catalogue estimates are indicative, with different inclusions. Your hospital confirms eligibility, treatment and the final quote."
            }
          />
        </p>
      </div>
    </section>
  );
}
export function CarePromises() {
  return (
    <section className="landing-section" aria-labelledby="promises-heading">
      <div className="container-custom">
        <p className="landing-eyebrow">
          <TranslatedText text={"The details behind your decision"} />
        </p>
        <h2 id="promises-heading" className="landing-title mb-9">
          <TranslatedText text={"Care should come"} />
          <br />
          <TranslatedText text={"with clarity."} />
        </h2>
        <div className="landing-promises-grid">
          {[
            {
              icon: ShieldCheck,
              title: "Know who provides your care",
              text: "Explore hospital profiles, specialist qualifications and the information available in the directory.",
            },
            {
              icon: FileText,
              title: "See the quote before you commit",
              text: "Review your hospital's itemised quote, inclusions and exclusions in your case workspace.",
            },
            {
              icon: MessagesSquare,
              title: "A place for every conversation",
              text: "Keep care-team messages, reports and travel details together throughout the journey.",
            },
            {
              icon: HeartHandshake,
              title: "Support beyond the return flight",
              text: "Keep using your recovery workspace and reconnect with the care team after your trip.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <Icon size={24} strokeWidth={1.25} />
              <h3>
                <TranslatedText text={title || ""} />{" "}
              </h3>
              <p>
                <TranslatedText text={text || ""} />{" "}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export function LandingQuestions() {
  const questions = [
    {
      q: "Where do I start?",
      a: "Share your treatment question and existing reports in a new care inquiry. You can compare hospital estimates or request a specialist opinion before making a travel decision.",
    },
    {
      q: "What does lifetime recovery support include?",
      a: "You can retain your case records, send recovery check-ins and continue care-team conversations after returning home, without a fixed week-based expiry. Further clinical consultations, rehabilitation or new services need separate arrangements and confirmed fees.",
    },
    {
      q: "Can I speak to a doctor before travelling?",
      a: "Yes. Choose a specialist and request a video consultation, or share your reports for a written second opinion. Your preferred appointment or delivery time is confirmed by the provider.",
    },
    {
      q: "Does the displayed treatment estimate include everything?",
      a: "Estimates vary by hospital and treatment. Review the itemised hospital quote for tests, procedure costs, stay, exclusions and any extra services before accepting it.",
    },
    {
      q: "Who arranges my visa invitation and airport pickup?",
      a: "Once a hospital booking is confirmed, the care team can coordinate an invitation request with that hospital and plan transport. A ground partner receives an assignment after your schedule and travel details are confirmed.",
    },
  ];
  return (
    <section
      className="landing-section border-t border-slate-200"
      aria-labelledby="questions-heading"
    >
      <div className="container-custom grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="landing-eyebrow">
            <TranslatedText text={"Before you begin"} />
          </p>
          <h2 id="questions-heading" className="landing-title">
            <TranslatedText text={"A few questions,"} />
            <br />
            <TranslatedText text={"answered."} />
          </h2>
          <LandingInquiryButton secondary>
            <TranslatedText text={"Ask the care team"} />
          </LandingInquiryButton>
        </div>
        <div className="landing-faq">
          {questions.map((item) => (
            <details key={item.q}>
              <summary>
                <TranslatedText text={item.q} />
                <span aria-hidden="true">+</span>
              </summary>
              <p>
                <TranslatedText text={item.a} />
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
