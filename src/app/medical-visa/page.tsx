import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { VisaChecklist } from "@/components/visa-checklist";
export const metadata = { title: "Medical visa checklist | MedBridge India" };
export default function Page() {
  return (
    <div className="editorial-page">
      <header className="public-page-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Visa & travel"} />
        </p>
        <PageHeading className="editorial-title">
          <TranslatedText text={"Prepare for your journey."} />
        </PageHeading>
        <p className="mt-5 text-slate-500">
          <TranslatedText
            text={
              "Build a document checklist for your country and medical visa category."
            }
          />
        </p>
      </header>
      <VisaChecklist />
    </div>
  );
}
