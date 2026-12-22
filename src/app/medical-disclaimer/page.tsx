import {UiCopy} from "@/components/ui-copy";
import { PageHeading } from "@/components/page-heading";
import Link from "@/components/workspace-link";
import {
  AlertCircle,
  ShieldAlert,
  HeartPulse,
  Stethoscope,
  ArrowLeft,
  PhoneCall,
} from "@/components/ui-icons";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Medical Disclaimer & Regulatory Notice | MedBridge India",
  description:
    "Important legal disclaimer on the non-diagnostic nature of MedBridge India, AI Care Assistant limitations, and compliance with the Indian Medical Council Act.",
};

export default function MedicalDisclaimerPage() {
  return (
    <div className="bg-[#FAFAF9] min-h-screen py-12">
      <div className="container-custom max-w-4xl space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link
            href="/"
            className="hover:text-slate-900 flex items-center gap-1"
          >
            <ArrowLeft strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span><UiCopy value="Home"/></span>
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">
            <UiCopy value="Medical Disclaimer"/>
          </span>
        </div>

        {/* Hero Header */}
        <div className="border-t border-slate-200/80 pt-8 sm:pt-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium uppercase tracking-wider">
            <AlertCircle
              strokeWidth={1.35}
              className="w-3.5 h-3.5 text-amber-600"
            />
            <span><UiCopy value="Mandatory Healthcare Notice"/></span>
          </div>
          <PageHeading className="text-3xl sm:text-4xl font-medium text-[#0B1F3A] tracking-tight">
            Medical Disclaimer & Clinical Ethics Notice
          </PageHeading>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            <UiCopy value="In compliance with the Indian Medical Council Regulations 2002 (Clause 6.1) and International Medical Tourism Guidelines."/>
          </p>
        </div>

        {/* Urgent Emergency Callout */}
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 sm:p-8 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
            <HeartPulse strokeWidth={1.35} className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 text-rose-900">
            <h3 className="font-medium text-base">
              <UiCopy value="Not for Acute Medical Emergencies"/>
            </h3>
            <p className="text-xs sm:text-sm text-rose-800 leading-relaxed">
              <UiCopy value="If you or the patient is experiencing a medical emergency (such as severe chest pain, stroke symptoms, acute respiratory distress, severe hemorrhage, or loss of consciousness),"/>{" "}
              <strong><UiCopy value="do NOT use this website"/></strong>. Immediately dial{" "}
              <strong>112</strong> <UiCopy value="in India (or"/> <strong>911</strong> <UiCopy value="in the USA / your local emergency telephone number) or visit the nearest hospital emergency room."/>
            </p>
          </div>
        </div>

        {/* Main Body */}
        <div className="border-t border-slate-200/80 pt-8 sm:pt-10 space-y-8 text-base text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                1
              </span>
              <span><UiCopy value="No Medical Advice or Diagnosis Provided"/></span>
            </h2>
            <p>
              <UiCopy value="The information, content, and materials provided on"/>{" "}
              <strong><UiCopy value="MedBridge India"/></strong> <UiCopy value="(including hospital comparisons, procedure descriptions, specialist biographies, and surgical cost package ranges) are made available strictly for educational, informational, and logistical coordination purposes."/>
            </p>
            <p className="font-semibold text-slate-900">
              <UiCopy value="Nothing contained on this website is intended to be, nor should it be interpreted as, medical advice, a clinical diagnosis, an individualized treatment plan, a prescription, or a prognosis."/>
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                2
              </span>
              <span>AI Care Assistant & Automated Triage Limitations</span>
            </h2>
            <p>
              <UiCopy value="Our care assistant and cost estimation calculators are designed to assist international patients in exploring procedure packages, understanding typical hospital stay durations, and formulating questions for clinical specialists."/>
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                <UiCopy value="The AI assistant does not possess medical licensing, cannot interpret complex pathology, and cannot recommend specific medication regimens."/>
              </li>
              <li>
                Automated cost breakdowns are algorithmic benchmarks. Final
                financial liability is determined exclusively by the treating
                hospital&apos;s formal quote.
              </li>
              <li>
                <UiCopy value="Patients must have their clinical condition evaluated directly by licensed doctors."/>
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                3
              </span>
              <span>
                <UiCopy value="Indian Medical Council Ethics Regulations (Clause 6.1)"/>
              </span>
            </h2>
            <p>
              <UiCopy value="In strict adherence to the"/>{" "}
              <strong>
                <UiCopy value="Indian Medical Council (Professional Conduct, Etiquette and Ethics) Regulations, 2002 (Clause 6.1)"/>
              </strong>{" "}
              <UiCopy value="and National Medical Commission guidelines:"/>
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                <UiCopy value="Doctor profiles display objective credentials, qualifications, verified specialty designations, and institutional affiliations."/>
              </li>
              <li>
                We strictly prohibit the publication of unverified comparative
                superlatives, such as &quot;No. 1 Surgeon&quot;, &quot;Best
                Doctor in India&quot;, or &quot;Guaranteed 100% Cure&quot;.
              </li>
              <li>
                <UiCopy value="All hospital accreditations (JCI, NABH, NABL) reflect public accreditation registry records."/>
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                4
              </span>
              <span><UiCopy value="Limitation of Clinical Liability"/></span>
            </h2>
            <p>
              <UiCopy value="MedBridge India does not endorse or recommend any specific surgeon, hospital, medical product, device, or clinical procedure. Selection of a hospital or specialist is the voluntary, autonomous decision of the patient and their family. MedBridge India disclaims any and all liability for clinical outcomes, medical complications, surgical procedures, or doctor-patient interactions."/>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
