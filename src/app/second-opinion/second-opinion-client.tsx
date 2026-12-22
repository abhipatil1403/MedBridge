"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { useMemo, useState } from "react";
import Link from "@/components/workspace-link";
import { PageHeading } from "@/components/page-heading";
import { ConsultBookingModal } from "@/components/consult-booking-modal";
import { PriceDisplay } from "@/components/price-display";
import { SmartMedicalImage } from "@/components/smart-image";
import { LandingInquiryButton } from "@/components/landing-actions";
import { buildOpinionBrief } from "@/lib/second-opinion";
import {
  ArrowUpRight,
  ArrowRight,
  FileText,
  Check,
  ShieldCheck,
  Video,
  MessagesSquare,
  HeartHandshake,
  ClipboardCheck,
  Search,
  Globe2,
  Layers,
  Stethoscope,
} from "@/components/ui-icons";
import type { Doctor } from "@/types/database";

const disciplines = [
  {
    name: "Heart & circulation",
    match: /cardi|heart|vascular/i,
    description:
      "Questions about heart procedures, test results and your care plan.",
  },
  {
    name: "Cancer care",
    match: /oncol|cancer/i,
    description: "Review the diagnosis and questions about proposed treatment.",
  },
  {
    name: "Bones, joints & spine",
    match: /ortho|spine/i,
    description: "Understand surgical and non-surgical options to discuss.",
  },
  {
    name: "Brain & nerves",
    match: /neuro/i,
    description:
      "Bring a neurological or neurosurgical plan for another review.",
  },
  {
    name: "Digestive health",
    match: /gastro|hepato|liver/i,
    description: "Organise your investigations and digestive health questions.",
  },
  {
    name: "Kidney & urinary care",
    match: /nephro|urolo/i,
    description: "Review kidney, urinary and related procedure options.",
  },
  {
    name: "Women's health",
    match: /gynae|gyne|obstet|fertil/i,
    description: "Ask about investigations, fertility and proposed procedures.",
  },
  {
    name: "Other specialties",
    match: /.*/,
    description: "Find the specialist whose practice matches your questions.",
  },
];
const priorities = [
  "Understand the diagnosis",
  "Compare treatment options",
  "Discuss recovery",
  "Understand risks",
  "Plan costs & travel",
  "Know what to ask next",
];
const recordOptions = [
  "Doctor's diagnosis / care plan",
  "Recent test results",
  "Imaging reports",
  "Current medicines",
  "Previous procedure records",
];
const questions = [
  [
    "When might a second opinion help?",
    "You may want another perspective before a major procedure, when there are several treatment options, or when parts of your current plan are unclear. Discuss timing with your treating doctor; urgent care should not wait for an online review.",
  ],
  [
    "What should I share?",
    "Start with your existing diagnosis or proposed plan, the questions you want answered, current medicines and the relevant reports you already have. Your specialist may request more information before completing a review.",
  ],
  [
    "Will I receive a diagnosis from the AI assistant?",
    "The assistant helps organise questions, records and coordination. Your written clinical opinion comes from the specialist. The decision brief is a preparation and comparison tool, not an automated diagnosis.",
  ],
  [
    "How much does a written opinion cost?",
    "The chosen specialist or hospital confirms the written-review scope, fee and delivery date after checking your records. Displayed video consultation prices are separate. Submitting a written-review request does not take a payment.",
  ],
  [
    "Can I also speak to the doctor?",
    "Yes. Use the video consultation button on a specialist's card to request an appointment. The provider confirms the time and the patient reviews the checkout amount before payment.",
  ],
  [
    "What if the second opinion differs from the first?",
    "Keep both perspectives and discuss the reasons with your treating doctor. The specialist may suggest further tests, an in-person examination or another review. The platform does not select a diagnosis on your behalf.",
  ],
  [
    "Where do my brief and reports go?",
    "Your submitted brief is saved with the consultation request in your private appointment workspace. Attached reports are available to authorised care participants. The specialist's written review appears there when completed.",
  ],
  [
    "Do I need to travel to India?",
    "You can prepare records and request a review from home. Some questions need a physical examination or further tests; your specialist confirms what can be assessed remotely. Travel is a separate decision.",
  ],
];
export function SecondOpinionClient({ doctors }: { doctors: Doctor[] }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [query, setQuery] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [limit, setLimit] = useState(6);
  const [booking, setBooking] = useState<{
    doctor: Doctor;
    type: "video" | "written_opinion";
    brief?: string;
  } | null>(null);
  const [currentPlan, setCurrentPlan] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [patientQuestions, setPatientQuestions] = useState("");
  const [records, setRecords] = useState<string[]>([]);
  const [briefDoctor, setBriefDoctor] = useState("");
  const filtered = useMemo(
    () =>
      doctors.filter(
        (d) =>
          (!discipline ||
            disciplines
              .find((x) => x.name === discipline)
              ?.match.test(d.specialty)) &&
          [d.full_name, d.specialty, d.city, d.hospital_affiliation_name]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [doctors, query, discipline],
  );
  const cities = [...new Set(doctors.map((d) => d.city).filter(Boolean))];
  const hospitals = new Set(
    doctors.map((d) => d.primary_hospital_id).filter(Boolean),
  ).size;
  const toggle = (values: string[], value: string) =>
    values.includes(value)
      ? values.filter((x) => x !== value)
      : [...values, value];
  const jump = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  const chooseSpecialty = (name: string) => {
    setDiscipline(name);
    setLimit(6);
    jump("opinion-specialists");
  };
  return (
    <div className="second-opinion-page">
      <section className="opinion-hero">
        <div className="container-custom opinion-hero-grid">
          <div>
            <p className="editorial-eyebrow"><UiCopy value="Second opinion"/></p>
            <PageHeading className="editorial-title">
              A big decision deserves another perspective.
            </PageHeading>
            <p className="opinion-lead">
              <UiCopy value="Make room for your questions before making your next care decision. Share your records with a specialist, understand the written review and keep the conversation together."/>
            </p>
            <div className="opinion-hero-actions">
              <button
                className="editorial-button"
                onClick={() => jump("opinion-brief")}
              >
                <UiCopy value="Prepare my second opinion"/> <ArrowRight size={16} />
              </button>
              <button
                className="opinion-quiet-link"
                onClick={() => jump("opinion-pricing")}
              >
                See services & pricing
              </button>
            </div>
            <div className="opinion-hero-trust">
              <span>
                <ShieldCheck size={18} /> <UiCopy value="Private care workspace"/>
              </span>
              <span>
                <Stethoscope size={18} /> <UiCopy value="Specialist-written reviews"/>
              </span>
              <span>
                <Globe2 size={18} /> <UiCopy value="Start from home"/>
              </span>
            </div>
          </div>
          <div className="opinion-hero-visual">
            <img
              src="/images/teleconsult-doctor.webp"
              alt={uiLabel("A doctor speaking with a patient in an online consultation")}
              fetchPriority="high"
            />
            <div className="opinion-hero-note">
              <span>
                <ClipboardCheck size={20} />
              </span>
              <div>
                <strong><UiCopy value="Your questions, in focus."/></strong>
                <p><UiCopy value="One brief. A human review. A place to return."/></p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <nav
        className="opinion-section-links container-custom"
        aria-label={uiLabel("Second opinion sections")}
      >
        {[
          ["Why another review", "opinion-why"],
          ["Services & pricing", "opinion-pricing"],
          ["Find a specialist", "opinion-specialists"],
          ["Prepare your brief", "opinion-brief"],
          ["Questions answered", "opinion-faq"],
        ].map(([label, id]) => (
          <button key={id} onClick={() => jump(id)}>
            {label}
          </button>
        ))}
      </nav>
      <section className="opinion-section container-custom" id="opinion-why">
        <div className="opinion-section-heading">
          <div>
            <p className="editorial-eyebrow"><UiCopy value="Why it matters"/></p>
            <h2>
              <UiCopy value="Understand the plan."/>
              <br />
              <UiCopy value="Make space for the questions."/>
            </h2>
          </div>
          <p>
            <UiCopy value="A second opinion can confirm a plan or introduce questions about other options. The value is a clearer discussion with your treating team."/>
          </p>
        </div>
        <div className="opinion-three-grid">
          {[
            [
              Search,
              "Understand the diagnosis",
              "Ask what your reports show, what is uncertain and whether further information is needed.",
            ],
            [
              Layers,
              "Explore the options",
              "Discuss the proposed approach, alternatives, likely recovery and the questions that matter to you.",
            ],
            [
              MessagesSquare,
              "Keep both perspectives",
              "Bring the written review back to your treating doctor and agree the next steps together.",
            ],
          ].map(([Icon, title, text]) => {
            const I = Icon as typeof Search;
            return (
              <article className="opinion-feature" key={String(title)}>
                <I size={24} strokeWidth={1.4} />
                <h3>{String(title)}</h3>
                <p>{String(text)}</p>
              </article>
            );
          })}
        </div>
        <p className="opinion-source">
          <UiCopy value="Learn more about second opinions in cancer care:"/>{" "}
          <a
            href="https://www.cancer.gov/about-cancer/managing-care/finding-cancer-care"
            target="_blank"
            rel="noopener noreferrer"
          >
            <UiCopy value="National Cancer Institute"/> <ActionArrow external />
          </a>
        </p>
      </section>
      <section className="opinion-section opinion-soft">
        <div className="container-custom">
          <div className="opinion-section-heading">
            <div>
              <p className="editorial-eyebrow">
                <UiCopy value="Different situations. A useful conversation."/>
              </p>
              <h2><UiCopy value="What could your review clarify?"/></h2>
            </div>
            <p>
              <UiCopy value="These are possible discussion scenarios, not promised outcomes."/>
            </p>
          </div>
          <div className="opinion-three-grid">
            {[
              [
                "01",
                "The plan is supported",
                "Understand why the current approach fits, what to expect and what to monitor.",
                "What should I know before continuing with my current plan?",
              ],
              [
                "02",
                "There is another option",
                "Explore why a different approach may be considered, including its trade-offs.",
                "What alternatives should I discuss with my treating doctor?",
              ],
              [
                "03",
                "More information is needed",
                "Clarify the missing records, investigations or examination needed before a decision.",
                "What additional information would help clarify my next step?",
              ],
            ].map(([n, title, text, prompt]) => (
              <article className="opinion-scenario" key={n}>
                <span>{n}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <button
                  onClick={() => {
                    setPatientQuestions(prompt);
                    jump("opinion-brief");
                  }}
                >
                  <UiCopy value="Add to my questions"/> <ArrowUpRight size={16} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section
        className="opinion-section container-custom"
        id="opinion-pricing"
      >
        <div className="opinion-section-heading">
          <div>
            <p className="editorial-eyebrow"><UiCopy value="A clear scope before you commit"/></p>
            <h2>
              <UiCopy value="Choose the conversation"/>
              <br />
              <UiCopy value="you need."/>
            </h2>
          </div>
          <p>
            <UiCopy value="Written-review fees and delivery dates are confirmed by the provider. Video prices are shown per specialist. Your request starts the discussion."/>
          </p>
        </div>
        <div className="opinion-three-grid">
          <article className="opinion-price-card">
            <FileText size={24} />
            <p className="opinion-kicker"><UiCopy value="Read, review, reflect"/></p>
            <h3><UiCopy value="Written specialist opinion"/></h3>
            <p className="opinion-price"><UiCopy value="Provider-confirmed quote"/></p>
            <p>
              <UiCopy value="A review of the records and questions you submit, with a written specialist response in your workspace."/>
            </p>
            <ul>
              <li>
                <Check /> <UiCopy value="Your existing reports and decision brief"/>
              </li>
              <li>
                <Check /> <UiCopy value="Questions and priorities shared together"/>
              </li>
              <li>
                <Check /> <UiCopy value="Written review kept with your request"/>
              </li>
            </ul>
            <button
              className="editorial-button-outline"
              onClick={() => jump("opinion-brief")}
            >
              <UiCopy value="Prepare a written review"/> <ArrowRight size={16} />
            </button>
          </article>
          <article className="opinion-price-card is-featured">
            <Video size={24} />
            <p className="opinion-kicker"><UiCopy value="Ask, listen, understand"/></p>
            <h3><UiCopy value="Online consultation"/></h3>
            <p className="opinion-price"><UiCopy value="Specialist-specific fee"/></p>
            <p>
              <UiCopy value="Request a live appointment to discuss your questions. Confirm the time and review payment before joining."/>
            </p>
            <ul>
              <li>
                <Check /> <UiCopy value="Fees visible on each specialist card"/>
              </li>
              <li>
                <Check /> <UiCopy value="Private room and appointment reminders"/>
              </li>
              <li>
                <Check /> <UiCopy value="Written-review requests priced separately"/>
              </li>
            </ul>
            <button
              className="editorial-button"
              onClick={() => jump("opinion-specialists")}
            >
              <Video size={16} /> <UiCopy value="Find a video consultation"/>
            </button>
          </article>
          <article className="opinion-price-card">
            <HeartHandshake size={24} />
            <p className="opinion-kicker"><UiCopy value="When care needs coordination"/></p>
            <h3><UiCopy value="A more complex review"/></h3>
            <p className="opinion-price"><UiCopy value="Scope agreed with your care team"/></p>
            <p>
              <UiCopy value="Ask for help organising records or exploring a hospital-led review across more than one specialty."/>
            </p>
            <ul>
              <li>
                <Check /> <UiCopy value="Your needs reviewed by a coordinator"/>
              </li>
              <li>
                <Check /> <UiCopy value="Specialist availability confirmed first"/>
              </li>
              <li>
                <Check /> <UiCopy value="Team, fees and timing agreed individually"/>
              </li>
            </ul>
            <LandingInquiryButton
              procedure="Complex second-opinion review"
              secondary
            >
              Ask the care team
            </LandingInquiryButton>
          </article>
        </div>
      </section>
      <section className="opinion-section opinion-soft">
        <div className="container-custom">
          <div className="opinion-section-heading">
            <div>
              <p className="editorial-eyebrow"><UiCopy value="Find the relevant expertise"/></p>
              <h2><UiCopy value="Start with your specialty."/></h2>
            </div>
            <p>
              <UiCopy value="Explore individual specialists in the current directory. Multi-specialty panels require separate hospital confirmation."/>
            </p>
          </div>
          <div className="opinion-specialty-grid">
            {disciplines
              .filter((d) => doctors.some((doc) => d.match.test(doc.specialty)))
              .map((d) => (
                <button key={d.name} onClick={() => chooseSpecialty(d.name)}>
                  <Stethoscope size={20} />
                  <strong>{d.name}</strong>
                  <span>{d.description}</span>
                  <em>
                    <UiCopy value="Explore specialists"/> <ArrowUpRight size={16} />
                  </em>
                </button>
              ))}
          </div>
        </div>
      </section>
      <section className="opinion-network">
        <div className="container-custom">
          <div>
            <p className="opinion-kicker"><UiCopy value="The directory behind your options"/></p>
            <h2>
              <UiCopy value="Reach a specialist in India."/>
              <br />
              <UiCopy value="Begin from wherever you are."/>
            </h2>
            <p>
              <UiCopy value="Your records can be shared remotely. The specialist confirms what can be assessed without an in-person visit."/>
            </p>
          </div>
          <div className="opinion-stats">
            {[
              [doctors.length, "Listed specialists"],
              [hospitals, "Hospitals represented"],
              [cities.length, "Indian cities"],
            ].map(([n, label]) => (
              <div key={label}>
                <strong>{n}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="opinion-city-list">
            {cities.slice(0, 10).map((city) => (
              <Link
                key={city}
                href={"/doctors?city=" + encodeURIComponent(city!)}
              >
                {city} <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
          <p className="opinion-stat-note">
            <UiCopy value="Counts describe the active specialists loaded from our directory. They are not clinical outcome or accreditation statistics."/>
          </p>
        </div>
      </section>
      <section className="opinion-section container-custom">
        <div className="opinion-section-heading">
          <div>
            <p className="editorial-eyebrow"><UiCopy value="From question to written review"/></p>
            <h2>
              <UiCopy value="A straightforward next step."/>
              <br />
              <UiCopy value="At each stage."/>
            </h2>
          </div>
          <button
            className="editorial-button-outline"
            onClick={() => jump("opinion-brief")}
          >
            <UiCopy value="Build my brief"/> <ArrowRight size={16} />
          </button>
        </div>
        <div className="opinion-process">
          {[
            [
              "Gather",
              "Bring your current diagnosis, plan and relevant records.",
            ],
            [
              "Prepare",
              "Write the questions and priorities you want addressed.",
            ],
            ["Choose", "Select a specialist and submit your private request."],
            ["Confirm", "The provider confirms scope, fee and delivery date."],
            [
              "Review",
              "Find the specialist's written response in your appointment.",
            ],
            ["Continue", "Discuss both perspectives with your treating team."],
          ].map(([title, text], i) => (
            <article key={title}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="opinion-section opinion-soft" id="opinion-brief">
        <div className="container-custom opinion-brief-layout">
          <div>
            <p className="editorial-eyebrow"><UiCopy value="Your decision brief"/></p>
            <h2>
              <UiCopy value="A review shaped"/>
              <br />
              <UiCopy value="around your questions."/>
            </h2>
            <p className="opinion-lead">
              <UiCopy value="Bring your starting point, priorities and records into one request. Your brief stays with the specialist's response so you can return to both perspectives."/>
            </p>
            <div className="opinion-brief-note">
              <ClipboardCheck size={24} />
              <p>
                <UiCopy value="This preparation tool organises what you share. Your specialist assesses the clinical information and confirms whether more records are needed."/>
              </p>
            </div>
          </div>
          <form
            className="opinion-brief-form"
            onSubmit={(e) => {
              e.preventDefault();
              const doctor = doctors.find((d) => d.id === briefDoctor);
              if (doctor)
                setBooking({
                  doctor,
                  type: "written_opinion",
                  brief: buildOpinionBrief({
                    currentPlan,
                    priorities: goals,
                    questions: patientQuestions,
                    records,
                  }),
                });
            }}
          >
            <label>
              <UiCopy value="Current diagnosis or proposed plan"/>
              <textarea
                className="editorial-field"
                rows={3}
                required
                maxLength={1800}
                value={currentPlan}
                onChange={(e) => setCurrentPlan(e.target.value)}
                placeholder={uiLabel("What has your treating doctor explained or recommended?")}
              />
            </label>
            <fieldset>
              <legend><UiCopy value="What matters to you?"/></legend>
              <div className="opinion-choice-chips">
                {priorities.map((goal) => (
                  <label
                    key={goal}
                    className={goals.includes(goal) ? "is-selected" : ""}
                  >
                    <input
                      type="checkbox"
                      checked={goals.includes(goal)}
                      onChange={() => setGoals(toggle(goals, goal))}
                    />
                    {goal}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <UiCopy value="Your questions for the specialist"/>
              <textarea
                className="editorial-field"
                rows={3}
                required
                maxLength={1800}
                value={patientQuestions}
                onChange={(e) => setPatientQuestions(e.target.value)}
                placeholder={uiLabel("What would you like another specialist to clarify?")}
              />
            </label>
            <fieldset>
              <legend><UiCopy value="Which records can you share?"/></legend>
              <div className="opinion-record-list">
                {recordOptions.map((record) => (
                  <label key={record}>
                    <input
                      type="checkbox"
                      checked={records.includes(record)}
                      onChange={() => setRecords(toggle(records, record))}
                    />
                    {record}
                  </label>
                ))}
              </div>
              <p>
                {records.length} <UiCopy value="of"/> {recordOptions.length} <UiCopy value="record categories marked available · Attach your files in the next step."/>
              </p>
            </fieldset>
            <label>
              <UiCopy value="Choose your reviewing specialist"/>
              <select
                required
                className="editorial-field"
                value={briefDoctor}
                onChange={(e) => setBriefDoctor(e.target.value)}
              >
                <option value="">Select a specialist</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} · {d.specialty}
                  </option>
                ))}
              </select>
            </label>
            <button className="editorial-button" disabled={!doctors.length}>
              <UiCopy value="Continue with my brief"/> <ArrowRight size={16} />
            </button>
            <p className="opinion-form-note">
              <UiCopy value="Review and submit after signing in. Your brief is saved with the consultation request; no payment is taken now."/>
            </p>
          </form>
        </div>
      </section>
      <section
        className="opinion-section container-custom"
        id="opinion-specialists"
      >
        <div className="opinion-section-heading">
          <div>
            <p className="editorial-eyebrow">
              <UiCopy value="Meet the person reviewing your care"/>
            </p>
            <h2><UiCopy value="Choose your specialist."/></h2>
          </div>
          <Link className="editorial-button-outline" href="/doctors">
            <UiCopy value="Browse the full directory"/> <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="opinion-directory-filters">
          <label>
            <Search size={16} />
            <input
              aria-label={uiLabel("Search second-opinion specialists")}
              placeholder={uiLabel("Name, specialty or hospital")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(6);
              }}
            />
          </label>
          <select
            aria-label={uiLabel("Filter specialty")}
            className="editorial-field"
            value={discipline}
            onChange={(e) => {
              setDiscipline(e.target.value);
              setLimit(6);
            }}
          >
            <option value="">All specialties</option>
            {disciplines.map((d) => (
              <option key={d.name}>{d.name}</option>
            ))}
          </select>
          <span aria-live="polite">{filtered.length} <UiCopy value="specialists"/></span>
        </div>
        <div className="opinion-doctor-grid">
          {filtered.slice(0, limit).map((d) => (
            <article className="opinion-doctor-card" key={d.id}>
              <div className="opinion-doctor-portrait">
                <SmartMedicalImage
                  src={d.image_url}
                  alt={d.full_name}
                  entityType="doctor"
                  aspectRatio="square"
                  wrapperClassName="h-full w-full"
                />
              </div>
              <div className="opinion-doctor-copy">
                <p className="opinion-kicker">{d.specialty}</p>
                <h3>
                  <Link href={"/doctors/" + d.slug}>{d.full_name}</Link>
                </h3>
                <p>
                  {d.hospital_affiliation_name ||
                    "Hospital affiliation not listed"}
                  {d.city ? " · " + d.city : ""}
                </p>
                <small>
                  {d.years_of_experience != null
                    ? d.years_of_experience + " years of experience listed"
                    : uiLabel("Experience details on profile")}
                </small>
                <button
                  className="editorial-button-outline"
                  onClick={() =>
                    setBooking({ doctor: d, type: "written_opinion" })
                  }
                >
                  <FileText size={16} /> <UiCopy value="Request written review"/>
                </button>
                <div className="opinion-doctor-video">
                  <span>
                    <UiCopy value="Video consultation"/>
                    <br />
                    {d.teleconsult_fee_usd != null ? (
                      <PriceDisplay
                        amountUsd={d.teleconsult_fee_usd}
                        size="sm"
                      />
                    ) : (
                      "Fee to confirm"
                    )}
                  </span>
                  <button
                    className="editorial-button"
                    onClick={() => setBooking({ doctor: d, type: "video" })}
                  >
                    <Video size={16} /> <UiCopy value="Book consult"/>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <p className="consultation-empty">
            <UiCopy value="No matching specialists. Try another specialty or search term."/>
          </p>
        )}
        {filtered.length > limit && (
          <button
            className="editorial-button-outline opinion-more"
            onClick={() => setLimit(limit + 6)}
          >
            <UiCopy value="Show more specialists"/>
          </button>
        )}
      </section>
      <section className="opinion-section opinion-soft">
        <div className="container-custom">
          <div className="opinion-section-heading">
            <div>
              <p className="editorial-eyebrow"><UiCopy value="Why review with MedBridge?"/></p>
              <h2>
                <UiCopy value="The details stay with you."/>
                <br />
                <UiCopy value="So does the conversation."/>
              </h2>
            </div>
            <p>
              <UiCopy value="Preparation, human expertise and follow-through in one care journey."/>
            </p>
          </div>
          <div className="opinion-advantages">
            {[
              [
                ClipboardCheck,
                "A patient-led decision brief",
                "Your starting plan and priorities reach the specialist alongside your questions.",
              ],
              [
                ShieldCheck,
                "Private, accountable access",
                "Your submitted records and review are available through the authorised appointment workspace.",
              ],
              [
                FileText,
                "Both perspectives together",
                "Return to your original brief and the completed specialist review, then download a discussion copy.",
              ],
              [
                HeartHandshake,
                "A place to continue",
                "Keep your case records and reconnect with your care team as your journey develops.",
              ],
            ].map(([Icon, title, text]) => {
              const I = Icon as typeof Search;
              return (
                <article key={String(title)}>
                  <I size={23} />
                  <h3>{String(title)}</h3>
                  <p>{String(text)}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section
        className="opinion-section container-custom opinion-faq"
        id="opinion-faq"
      >
        <div>
          <p className="editorial-eyebrow"><UiCopy value="Before you begin"/></p>
          <h2>
            <UiCopy value="A few questions,"/>
            <br />
            <UiCopy value="answered."/>
          </h2>
          <button
            className="editorial-button-outline"
            onClick={() => jump("opinion-brief")}
          >
            <UiCopy value="Start with your questions"/>
          </button>
        </div>
        <div>
          {questions.map(([title, text]) => (
            <section key={title}>
              <header>{title}</header>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </section>
      <section className="opinion-closing">
        <div className="container-custom">
          <div>
            <p className="opinion-kicker"><UiCopy value="Your next step can start here."/></p>
            <h2>
              <UiCopy value="Bring your questions."/>
              <br />
              <UiCopy value="Take a clearer conversation forward."/>
            </h2>
          </div>
          <button
            className="editorial-button"
            onClick={() => jump("opinion-brief")}
          >
            <UiCopy value="Prepare my second opinion"/> <ArrowRight size={16} />
          </button>
        </div>
      </section>
      {booking && (
        <ConsultBookingModal
          key={booking.doctor.id + booking.type}
          isOpen
          onClose={() => setBooking(null)}
          doctor={booking.doctor}
          consultType={booking.type}
          initialNotes={booking.brief}
        />
      )}
    </div>
  );
}
