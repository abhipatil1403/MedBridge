"use client";
import {UiCopy} from "@/components/ui-copy";
import { TranslatedText } from "@/components/translated-text";
import Link from "@/components/workspace-link";
import { usePathname } from "next/navigation";
import { PortalActionButton } from "./portal-action-button";
import { WhatsAppContact } from "./care-contact";
const COLUMNS = [
  {
    title: "Find care",
    links: [
      ["Treatments", "/treatments"],
      ["Hospitals", "/hospitals"],
      ["Specialists", "/doctors"],
      ["Compare costs", "/cost-comparison"],
    ],
  },
  {
    title: "Plan your journey",
    links: [
      ["Medical visa", "/medical-visa"],
      ["Flights & stays", "/book-flights"],
      ["Travel concierge", "/travel-concierge"],
      ["Second opinion", "/second-opinion"],
      ["Recovery support plans", "/recovery-packages"],
      ["Neurorehabilitation", "/neuro-rehab"],
    ],
  },
  {
    title: "Stay connected",
    links: [
      ["Case tracker", "/patient/cases"],
      ["About us", "/about-us"],
      ["Patient journeys", "/patient-stories"],
      ["Partner with us", "/partner-with-us"],
      ["Care insights", "/insights"],
      ["Sign in", "/login"],
      ["Contact care team", "/#ai-assistant"],
    ],
  },
];
export function Footer() {
  const pathname = usePathname();
  if (
    /^\/profile(?:\/|$)/.test(pathname) ||
    /^\/(workspace|ai|consultations|patient|ops|provider|compliance|partner|admin|portal)(?:\/|$)/.test(
      pathname,
    )
  )
    return null;
  return (
    <footer className="border-t border-slate-200/80 bg-[#F5F5F3] py-12 text-slate-600">
      <div className="container-custom">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-slate-200/80">
          <div className="lg:pr-8">
            <Link
              href="/"
              className="text-lg font-semibold tracking-tight text-[#0B1F3A]"
            >
              <UiCopy value="MedBridge India"/>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6">
              <TranslatedText text={"A clearer path to care in India."} />
            </p>
            <div className="mt-5"><WhatsAppContact appearance="text" /></div>
          </div>
          {COLUMNS.map((c) => (
            <div key={c.title} className="lg:px-8">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                <TranslatedText text={c.title || ""} />
              </h2>
              <ul className="mt-4 space-y-3">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    {href === "/#ai-assistant" ? (
                      <PortalActionButton
                        action="assistant"
                        className="text-sm hover:text-[#0B5C4C]"
                      >
                        <TranslatedText text={label || ""} />
                      </PortalActionButton>
                    ) : (
                      <Link
                        href={href}
                        className="text-sm hover:text-[#0B5C4C]"
                      >
                        <TranslatedText text={label || ""} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-start justify-between gap-5 border-t border-slate-200/80 pt-6 text-xs leading-6 text-slate-500">
          <p className="max-w-xl">
            <TranslatedText
              text={
                "Care coordination by MedBridge. Clinical advice and final quotes come from your hospital."
              }
            />
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} <UiCopy value="MedBridge India"/></span>
            <Link href="/privacy-policy">
              <TranslatedText text={"Privacy"} />
            </Link>
            <Link href="/terms-of-service">
              <TranslatedText text={"Terms"} />
            </Link>
            <Link href="/medical-disclaimer">
              <TranslatedText text={"Medical disclaimer"} />
            </Link>
            <Link href="/provider-data"><UiCopy value="Provider sources · © OpenStreetMap contributors"/></Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
