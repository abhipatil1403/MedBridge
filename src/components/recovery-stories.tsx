"use client";
import { TranslatedText } from "@/components/translated-text";
import { useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { recoveryStories } from "@/data/landing-page";
import Link from "@/components/workspace-link";
export function RecoveryStories() {
  const [selected, setSelected] = useState(0);
  const story = recoveryStories[selected];
  return (
    <section
      className="landing-stories landing-section"
      id="patient-stories"
      aria-labelledby="stories-heading"
    >
      <div className="container-custom">
        <div className="landing-section-heading">
          <div>
            <p className="landing-eyebrow">
              <TranslatedText text={"Life beyond the hospital"} />
            </p>
            <h2 id="stories-heading">
              <TranslatedText text={"Every recovery has"} />
              <br />
              <TranslatedText text={"a journey behind it."} />
            </h2>
          </div>
          <p className="max-w-md text-base leading-7 text-slate-300">
            <TranslatedText
              text={
                "The details that matter: feeling prepared, having someone to ask and knowing where your records are when you return home."
              }
            />
          </p>
        </div>
        <div className="landing-story-grid">
          <article className="landing-story-feature">
            <div className="flex items-center gap-3">
              <span className="landing-story-avatar">{story.initials}</span>
              <div>
                <span className="block text-sm text-emerald-200">
                  <TranslatedText text={story.care} />
                </span>
                <span className="block mt-1 text-sm text-slate-300">
                  <TranslatedText text={story.person} />
                </span>
              </div>
            </div>
            <h3>
              <TranslatedText text={story.name} />
            </h3>
            <p className="text-base text-slate-300 leading-7">
              <TranslatedText text={story.summary} />
            </p>
            <ul className="mt-6 space-y-3">
              {story.milestones.map((m) => (
                <li
                  key={m}
                  className="flex items-start gap-3 text-sm leading-6 text-slate-200"
                >
                  <Check size={16} className="shrink-0 text-emerald-200 mt-1" />
                  <TranslatedText text={m} />
                </li>
              ))}
            </ul>
            <Link
              href="/patient/cases"
              className="mt-8 inline-flex text-sm font-medium text-emerald-200"
            >
              <TranslatedText text={"Explore your care workspace"} />
            </Link>
          </article>
          <div
            className="landing-story-options"
            aria-label="Illustrative patient journeys"
          >
            {recoveryStories.map((item, i) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
              >
                <MessageCircle size={20} strokeWidth={1.3} />
                <span>
                  <strong>
                    <TranslatedText text={item.name} />
                  </strong>
                  <small>
                    <TranslatedText text={item.focus} />
                  </small>
                </span>
              </button>
            ))}
            <p className="text-sm text-slate-400 leading-6 pt-3">
              <TranslatedText
                text={
                  "Illustrative stories using fictional names. These examples explain the care journey; they are not verified patient testimonials or clinical outcomes."
                }
              />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
