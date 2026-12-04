"use client";
import Link from "@/components/workspace-link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Lock } from "lucide-react";
import { PortalActionButton } from "./portal-action-button";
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
    ],
  },
  {
    title: "Stay connected",
    links: [
      ["Case tracker", "/patient/cases"],
      ["Become a care partner", "/ccp"],
      ["Sign in", "/login"],
      ["Contact care team", "/#ai-assistant"],
    ],
  },
];
export function Footer() {
  const pathname = usePathname();
  if (
    /^\/(patient|ops|provider|compliance|partner|admin|portal)(?:\/|$)/.test(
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
              MedBridge India
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6">
              A clearer path to care in India.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck strokeWidth={1.35} className="h-3.5 w-3.5" />
                NMC Clause 6.1
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock strokeWidth={1.35} className="h-3.5 w-3.5" />
                DPDP Act 2023
              </span>
            </div>
          </div>
          {COLUMNS.map((c) => (
            <div key={c.title} className="lg:px-8">
              <h2 className="text-sm font-semibold text-[#0B1F3A]">
                {c.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    {href === "/#ai-assistant" ? (
                      <PortalActionButton
                        action="assistant"
                        className="text-sm hover:text-[#0B5C4C]"
                      >
                        {label}
                      </PortalActionButton>
                    ) : (
                      <Link
                        href={href}
                        className="text-sm hover:text-[#0B5C4C]"
                      >
                        {label}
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
            Care coordination by MedBridge. Clinical advice and final quotes
            come from your hospital.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} MedBridge India</span>
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/terms-of-service">Terms</Link>
            <Link href="/medical-disclaimer">Medical disclaimer</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
