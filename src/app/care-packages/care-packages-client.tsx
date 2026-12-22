"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import Link from "@/components/workspace-link";
import { PriceDisplay } from "@/components/price-display";
export function CarePackagesClient() {
  const {t:uiLabel}=useInterfaceLanguage();
  return (
    <>
      <div className="grid gap-8 md:grid-cols-3">
        {[
          {
            name: "Free",
            fee: 0,
            description: "Explore your options",
            features: [
              "Hospital and specialist directories",
              "Published treatment estimates",
              "Provider comparisons",
            ],
            href: "/hospitals",
            cta: "Explore hospitals",
          },
          {
            name: "Assisted",
            fee: 99,
            description: "Plan with a care coordinator",
            features: [
              "Hospital shortlisting",
              "Itemized quote coordination",
              "Document and visa support",
            ],
            href: "#",
            cta: "Request assisted care",
          },
          {
            name: "Concierge",
            fee: 499,
            description: "Coordinate your whole journey",
            features: [
              "Assisted care planning",
              "Travel and stay coordination",
              "Ground support requests",
            ],
            href: "#",
            cta: "Request concierge care",
          },
        ].map((p) => (
          <article key={p.name} className="border-t border-slate-200/80 py-7">
            <p className="text-sm text-[#0B5C4C]">{p.name}</p>
            <h2 className="mt-3 text-2xl font-medium">{p.description}</h2>
            <div className="mt-5">
              <PriceDisplay amountUsd={p.fee} />
              <span className="ml-2 text-xs text-slate-500">
                {p.fee ? uiLabel("coordination plan") : uiLabel("to explore")}
              </span>
            </div>
            <ul className="my-7 divide-y divide-slate-200/70 text-sm text-slate-500">
              {p.features.map((f) => (
                <li key={f} className="py-4">
                  {f}
                </li>
              ))}
            </ul>
            {p.name === "Free" ? (
              <Link className="editorial-button" href={p.href}>
                {p.cta} <ActionArrow />
              </Link>
            ) : (
              <button
                className="editorial-button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("open_quote_modal", {
                      detail: { tier: p.name },
                    }),
                  )
                }
              >
                {p.cta} <ActionArrow />
              </button>
            )}
          </article>
        ))}
      </div>
      <p className="mt-6 border-t border-slate-200/80 pt-5 text-xs text-slate-500">
        <UiCopy value="Hospital treatment, travel, stays and third-party services are quoted separately. Scope and charges are confirmed before booking."/>
      </p>
    </>
  );
}
