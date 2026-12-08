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
  ArrowUpRight,
  Plus,
} from "lucide-react";
import { LandingInquiryButton, WrittenOpinionPreview } from "./landing-actions";
import { DestinationArtwork } from "./landing-artwork";
import { ProcedureDeck } from "./procedure-deck";
import procedureStyles from "./procedure-deck.module.css";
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
              <TranslatedText text={"Plan. Treat. Recover."} />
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
            }, index) => (
              <article
                key={title}
                data-plan={title.toLowerCase()}
                className={
                  "landing-plan " + (highlight ? "landing-plan-highlight" : "")
                }
              >
                <div className="landing-plan-topline">
                  <span className="landing-phase-icon"><Icon size={25} strokeWidth={1.4} /></span>
                  <span className="landing-phase-number" aria-hidden="true">0{index + 1}</span>
                </div>
                <div className="landing-plan-caption">
                  <p className="landing-plan-when"><TranslatedText text={when} /></p>
                  {highlight && (
                    <span className="landing-lifetime-badge">
                      <TranslatedText text={"Lifetime recovery"} />
                    </span>
                  )}
                </div>
                <h3>
                  <TranslatedText text={title || ""} />{" "}
                </h3>
                <p className="landing-plan-intro">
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
      className={`landing-section landing-soft-section ${procedureStyles.section}`}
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
        <ProcedureDeck
          procedures={procedureHighlights(costs).filter(
            (p) => !activeSlugs || activeSlugs.includes(p.slug),
          )}
        />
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
    <section
      className="landing-section landing-section-muted"
      id="why-medbridge"
      aria-labelledby="promises-heading"
    >
      <div className="container-custom">
        <p className="landing-eyebrow">
          <TranslatedText text={"Why MedBridge"} />
        </p>
        <h2 id="promises-heading" className="landing-title mb-9">
          <TranslatedText text={"Your care journey, connected."} />
          <br />
          <TranslatedText text={"Your choices, always yours."} />
        </h2>
        <p className="mb-8 max-w-3xl text-base leading-7 text-slate-500">
          From your first question to life back home, keep the decisions,
          documents and people involved in your care together. Here is what you
          can actually use in MedBridge today.
        </p>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Make an informed choice",
              text: "Compare published hospital details, specialist qualifications and itemised quotes. Partner discounts are shown separately; they do not determine the order of the care directory.",
            },
            {
              icon: FileText,
              title: "Know what you are agreeing to",
              text: "Review a hospital's quote, inclusions and exclusions before accepting. Confirm consultation time, timezone, fee and exact payment currency before checkout.",
            },
            {
              icon: MessagesSquare,
              title: "One case, fewer loose ends",
              text: "Keep your questions, quotes, appointments and care-team messages in one workspace. Your private report vault lets you reuse only the records you choose to share.",
            },
            {
              icon: HeartHandshake,
              title: "Stay connected for life after treatment",
              text: "Keep your records, send recovery check-ins and reconnect with your care team after returning home. Your recovery workspace has no fixed week-based expiry.",
            },
            {
              icon: Plane,
              title: "Plan the practical journey too",
              text: "Coordinate visa invitations, arrival details, local transport and accommodation alongside your care plan. Confirm each service and its terms before committing.",
            },
            {
              icon: Video,
              title: "Human expertise, with useful preparation",
              text: "Talk to a specialist by video or request a written opinion. The care assistant helps organise your search and questions; clinical reviews come from the specialist.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="landing-promise-card rounded-2xl border border-[#dce6df] bg-white p-6"
            >
              <Icon
                size={24}
                strokeWidth={1.25}
                className="mb-5 text-[#0b5c4c]"
              />
              <h3 className="mb-3 text-xl font-medium">
                <TranslatedText text={title || ""} />{" "}
              </h3>
              <p className="text-sm leading-7 text-slate-500">
                <TranslatedText text={text || ""} />{" "}
              </p>
            </article>
          ))}
        </div>
        <div className="landing-care-callout mt-7 flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-slate-200/80 bg-white p-6">
          <div className="max-w-2xl">
            <h3 className="text-lg font-medium">
              Clear boundaries. A lasting connection.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Lifetime support means access to your workspace, records and
              recovery communication. Clinical consultations, rehabilitation and
              travel services are quoted separately by the relevant provider.
              You stay in control of the next step.
            </p>
          </div>
          <span>
            <LandingInquiryButton>
              <TranslatedText text="Start my care plan" />
            </LandingInquiryButton>
          </span>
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
      q: "Can you help with e-Medical, M-1 and M-3 visa letters?",
      a: "Your treating hospital issues the medical invitation letter; the care team can coordinate the request once your hospital plan is confirmed. M-1 covers conventional medical treatment, while M-3 covers AYUSH treatment. Confirm the correct visa category, eligibility and documents with the official Indian visa portal or your Indian mission. Visa approval rests with the authorities.",
      href: "https://www.eoiparis.gov.in/page/Regular-Visa/",
      source: "Check official medical visa guidance",
    },
    {
      q: "How are my records kept separate, and what about DPDP privacy?",
      a: "Your personal report vault is separate from records you choose to share with a care case. Access follows the case's assigned roles and sharing permissions. Review sharing history, manage access and raise a privacy request from your account. Our privacy notice explains retention, deletion and the limits of these safeguards; access controls alone are not a legal compliance certification.",
      href: "/privacy-policy",
      source: "Read our privacy notice",
    },
    {
      q: "Who arranges my visa invitation and airport pickup?",
      a: "Once a hospital booking is confirmed, the care team can coordinate an invitation request with that hospital and plan transport. A ground partner receives an assignment after your schedule and travel details are confirmed.",
    },
  ];
  return (
    <section
      className="landing-section landing-questions"
      id="care-questions"
      aria-labelledby="questions-heading"
    >
      <div className="container-custom grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="landing-faq-intro lg:col-span-5">
          <p className="landing-eyebrow">
            <TranslatedText text={"Before you begin"} />
          </p>
          <h2 id="questions-heading" className="landing-title">
            <TranslatedText text={"A few questions,"} />
            <br />
            <TranslatedText text={"answered."} />
          </h2>
          <p className="mt-5 mb-7 max-w-sm text-base leading-relaxed text-slate-600">
            <TranslatedText text="Understand your quote, travel documents and privacy before you decide. Keep your care team close through recovery." />
          </p>
          <LandingInquiryButton secondary>
            <TranslatedText text={"Ask the care team"} />
          </LandingInquiryButton>
        </div>
        <div className="landing-faq lg:col-span-7">
          {questions.map((item) => (
            <details key={item.q}>
              <summary>
                <span>
                  <TranslatedText text={item.q} />
                </span>
                <Plus size={18} strokeWidth={1.35} aria-hidden="true" />
              </summary>
              <div className="landing-faq-answer">
                <p>
                  <TranslatedText text={item.a} />
                </p>
                {item.href && (
                  <a className="landing-faq-source" href={item.href}>
                    <TranslatedText text={item.source || ""} />
                    <ArrowUpRight size={16} strokeWidth={1.35} aria-hidden="true" />
                  </a>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
