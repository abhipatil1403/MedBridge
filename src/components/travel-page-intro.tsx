"use client";
import { useContext } from "react";
import { PageHeading, PortalHeadingContext } from "./page-heading";
import { TranslatedText } from "./translated-text";
import Link from "./workspace-link";
export function TravelPageIntro() {
  const inPortal = useContext(PortalHeadingContext);
  if (inPortal) return null;
  return (
    <header className="mb-12 grid gap-6 border-b border-slate-200/80 pb-9 lg:grid-cols-2">
      <div>
        <p className="editorial-eyebrow">
          <TranslatedText text={"Flights & stays"} />
        </p>
        <PageHeading className="editorial-title">
          <TranslatedText text={"Arrive with a plan."} />
        </PageHeading>
      </div>
      <div className="self-end">
        <p className="max-w-lg text-slate-500">
          <TranslatedText
            text={
              "Search flights and stays near your hospital. Confirm treatment dates and fit-to-fly advice before booking."
            }
          />
        </p>
        <Link
          href="/medical-visa"
          className="mt-4 inline-block text-sm text-[#0B5C4C]"
        >
          <TranslatedText text={"Prepare your visa checklist →"} />
        </Link>
      </div>
    </header>
  );
}
