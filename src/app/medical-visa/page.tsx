import { VisaChecklist } from "@/components/visa-checklist";
export const metadata = { title: "Medical visa checklist | MedBridge India" };
export default function Page() {
  return (
    <div className="editorial-page">
      <header className="mb-12 max-w-3xl">
        <p className="editorial-eyebrow">Visa & travel</p>
        <h1 className="editorial-title">Prepare for your journey.</h1>
        <p className="mt-5 text-slate-500">
          Build a document checklist for your country and medical visa category.
        </p>
      </header>
      <VisaChecklist />
    </div>
  );
}
