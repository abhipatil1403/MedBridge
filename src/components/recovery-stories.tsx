"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { ActionArrow } from "@/components/action-arrow";
import { TranslatedText } from "@/components/translated-text";
import { useState } from "react";
import { ArrowUpRight } from "@/components/ui-icons";
import { recoveryStories } from "@/data/landing-page";
import Link from "@/components/workspace-link";
export function RecoveryStories() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [active, setActive] = useState("");
  const excerpts: Record<string, string> = {
    "a-new-routine":
      "Amina keeps plans, appointments and recovery updates in one place, from the first enquiry to life back home.",
    "clarity-before-a-decision":
      "Daniel brings a written specialist opinion to his doctor before deciding whether to travel.",
    "care-across-borders":
      "Fatima keeps discharge records and follow-up questions together, with a way to reconnect after returning home.",
  };
  const stories = [recoveryStories[1], recoveryStories[0], recoveryStories[2]];
  return (
    <section
      className="landing-stories landing-section"
      id="patient-stories"
      aria-labelledby="stories-heading"
    >
      <div className="container-custom">
        <div className="journey-section-heading">
          <p className="landing-eyebrow">
            <TranslatedText text="Life beyond the hospital" />
          </p>
          <h2 id="stories-heading">
            <TranslatedText text="Every recovery has" />
            <br />
            <TranslatedText text="a journey behind it." />
          </h2>
          <p>
            <TranslatedText text="The details that matter: feeling prepared, having someone to ask and knowing where your records are when you return home." />
          </p>
        </div>
        <div
          className="journey-deck"
          aria-label={uiLabel("Illustrative patient journeys")}
          onMouseLeave={(e) => {
            if (!e.currentTarget.contains(document.activeElement))
              setActive("");
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setActive("");
          }}
        >
          {stories.map((story, index) => {
            const expanded = active === story.id;
            return (
              <article
                key={story.id}
                className={`journey-card journey-card-${index}${index === 1 ? " is-featured" : ""}${expanded ? " is-active" : ""}`}
                onMouseEnter={() => setActive(story.id)}
                onFocusCapture={() => setActive(story.id)}
              >
                <div className="journey-person">
                  <span className="journey-monogram" aria-hidden="true">
                    {story.initials}
                  </span>
                  <div>
                    <p>
                      <TranslatedText text={story.person} />
                    </p>
                    <span>
                      <TranslatedText text={story.care} />
                    </span>
                  </div>
                </div>
                <h3>
                  <TranslatedText text={story.name} />
                </h3>
                <p className="journey-summary">
                  <TranslatedText text={excerpts[story.id]} />
                </p>
                <button
                  type="button"
                  className="journey-read"
                  aria-expanded={expanded}
                  aria-controls={`journey-${story.id}`}
                  onClick={() => setActive(story.id)}
                >
                  <TranslatedText
                    text={expanded ? "Journey details" : "Read the journey"}
                  />
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
                <div
                  className="journey-card-details"
                  id={`journey-${story.id}`}
                  inert={!expanded}
                  aria-hidden={!expanded}
                >
                  <div>
                    <ol>
                      {story.milestones.map((milestone, i) => (
                        <li key={milestone}>
                          <span aria-hidden="true">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <p>
                            <TranslatedText text={milestone} />
                          </p>
                        </li>
                      ))}
                    </ol>
                    <Link
                      href="/patient/cases"
                      className="journey-workspace-link"
                    >
                      <TranslatedText text="Explore your care workspace" />
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className="journey-disclosure">
          <TranslatedText text="Illustrative stories using fictional names. These examples explain the care journey; they are not verified patient testimonials or clinical outcomes." />
        </p>
        <div className="care-story-links"><Link href="/patient-stories" className="landing-button-secondary">Explore patient journeys <ActionArrow /></Link><Link href="/recovery-packages" className="landing-button-secondary">Recovery support plans <ActionArrow /></Link></div>
      </div>
    </section>
  );
}
