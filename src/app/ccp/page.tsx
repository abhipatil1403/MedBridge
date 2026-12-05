import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { PartnerApplicationForm } from "./partner-application-form";
export const metadata = {
  title: "Certified Care Partner application | MedBridge India",
};
export default function Page() {
  return (
    <div className="editorial-page">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <header>
          <p className="editorial-eyebrow">
            <TranslatedText text={"Certified Care Partners"} />
          </p>
          <PageHeading className="editorial-title">
            <TranslatedText text={"Be part of"} />
            <br />
            <TranslatedText text={"better journeys."} />
          </PageHeading>
          <p className="mt-6 max-w-md text-slate-500">
            <TranslatedText
              text={
                "Apply to support patients with transport, interpretation, stays or hospital care."
              }
            />
          </p>
          <ol className="mt-10 divide-y divide-slate-200/80 border-y border-slate-200/80 text-sm">
            {[
              "Share your organization and services",
              "Complete credential and compliance review",
              "Receive approval before accepting assignments",
            ].map((s, i) => (
              <li key={s} className="flex gap-4 py-5">
                <span className="text-slate-400">0{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </header>
        <PartnerApplicationForm />
      </div>
    </div>
  );
}
