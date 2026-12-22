import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import { notFound } from "next/navigation";
import { recoveryPackages } from "@/data/recovery-packages";
import { PageHeading } from "@/components/page-heading";
import { SmartMedicalImage } from "@/components/smart-image";
import { LandingInquiryButton } from "@/components/landing-actions";
import { CareContactPanel } from "@/components/care-editorial";
export function generateStaticParams() { return recoveryPackages.map(p=>({slug:p.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; const p=recoveryPackages.find(p=>p.slug===slug); return {title:`${p?.name || "Recovery support"} | MedBridge India`}; }
export default async function RecoveryDetail({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;const p=recoveryPackages.find(p=>p.slug===slug);if(!p)notFound();
  return <div className="editorial-page care-editorial-page"><Link className="workspace-back" href="/recovery-packages"><UiCopy value="← All recovery plans"/></Link><header className="care-editorial-hero"><div><p className="editorial-eyebrow">{p.category}</p><PageHeading className="editorial-title">{p.name}</PageHeading><p className="care-copy">{p.intro}</p><LandingInquiryButton procedure={`Recovery support: ${p.name}`}>Request a personalised plan</LandingInquiryButton></div><SmartMedicalImage src={`/images/${p.image}`} alt={p.name} entityType="scene" aspectRatio="4/3" wrapperClassName="rounded-3xl" /></header><section className="care-scope-panel"><h2><UiCopy value="What we can help coordinate"/></h2><ul className="care-checklist">{p.items.map(i=><li key={i}>{i}</li>)}</ul><p><UiCopy value="Provider availability, clinical suitability, number of sessions, delivery method and fees are confirmed in your proposal. Requesting this plan does not book or pay for clinical care. Follow your treating clinician's instructions; use local emergency services for urgent symptoms."/></p></section><section><h2><UiCopy value="Keep your recovery connected."/></h2><p className="care-copy"><UiCopy value="Save records in your private report vault, share only the files you choose with a case, and use your case messages to follow arrangements. Further consultations can be requested through the specialist directory."/></p><div className="care-contact-actions"><Link href="/profile/reports" className="landing-button-secondary"><UiCopy value="Open report vault"/></Link><Link href="/doctors" className="landing-button-secondary"><UiCopy value="Find a specialist"/></Link></div></section><CareContactPanel topic={`Recovery support: ${p.name}`} /></div>;
}
