import {UiCopy} from "@/components/ui-copy";
import { PageHeading } from "@/components/page-heading";
import { CarePackagesClient } from "./care-packages-client";
export const metadata = { title: "Care plans | MedBridge India" };
export default function Page() {
  return (
    <div className="editorial-page">
      <header className="mb-12 max-w-2xl">
        <p className="editorial-eyebrow"><UiCopy value="Care on your terms"/></p>
        <PageHeading className="editorial-title">Choose the support you need.</PageHeading>
        <p className="mt-5 text-slate-500">
          <UiCopy value="Explore independently or request help with your treatment journey."/>
        </p>
      </header>
      <CarePackagesClient />
    </div>
  );
}
