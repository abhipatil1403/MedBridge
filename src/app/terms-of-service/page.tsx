import { PageHeading } from "@/components/page-heading";
import Link from "@/components/workspace-link";
import {
  FileText,
  ShieldCheck,
  Scale,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Building2,
} from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service & Facilitation Agreement | MedBridge India",
  description:
    "Review the terms governing MedBridge India medical travel discovery, surgical cost estimates, hospital quote requests, and care coordination services.",
};

export default function TermsOfServicePage() {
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
            <span>Home</span>
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">Terms of Service</span>
        </div>

        {/* Hero Header */}
        <div className="border-t border-slate-200/80 pt-8 sm:pt-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-[#0B5C4C] text-xs font-medium uppercase tracking-wider border-t border-slate-200/80">
            <Scale strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span>Facilitation Agreement</span>
          </div>
          <PageHeading className="text-3xl sm:text-4xl font-medium text-[#0B1F3A] tracking-tight">
            Terms of Service & Medical Travel Facilitation
          </PageHeading>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            Last Updated: November 20, 2026 · Governing all international
            patient inquiries, quotes, and care coordination on MedBridge India.
          </p>
        </div>

        {/* Main Body */}
        <div className="border-t border-slate-200/80 pt-8 sm:pt-10 space-y-8 text-base text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                1
              </span>
              <span>Nature of Platform & Non-Clinical Status</span>
            </h2>
            <p>
              MedBridge India Technologies Pvt. Ltd. operates exclusively as a
              digital medical travel facilitation and administrative concierge
              platform. MedBridge India is{" "}
              <strong>
                NOT a hospital, clinic, nursing home, or licensed medical
                healthcare provider
              </strong>
              . No doctor-patient relationship is formed between MedBridge India
              and any user. All clinical diagnostics, medical evaluations,
              surgical procedures, and post-operative care are provided
              exclusively by independent accredited healthcare institutions and
              licensed physicians.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                2
              </span>
              <span>Indicative Cost Estimates vs. Hospital Binding Quotes</span>
            </h2>
            <p>
              Costs presented on our public website (including the Cost
              Comparison Engine and Treatment Catalog) represent non-binding
              indicative benchmarks based on historical package averages:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                Actual surgical fees depend upon in-person pre-operative
                evaluations, comorbid conditions, chosen implant specifications,
                and length of ICU/ward stay.
              </li>
              <li>
                A financial estimate becomes legally binding only when a formal
                itemized quote is issued by the treating hospital&apos;s
                International Patient Department (IPD) and verified by a
                MedBridge Care Coordinator.
              </li>
              <li>
                The treating hospital reserves the right to revise estimates if
                pre-admission diagnostic work reveals unexpected medical
                complexities.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                3
              </span>
              <span>Teleconsultations & Second Opinion Guidelines</span>
            </h2>
            <p>
              Virtual video consultations and written second opinions arranged
              through MedBridge India are for guidance and informational review
              only:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                Teleconsultations adhere to the{" "}
                <strong>Telemedicine Practice Guidelines (2020)</strong> issued
                by the Medical Council of India / National Medical Commission.
              </li>
              <li>
                Online opinions do not replace in-person physical clinical
                examination.
              </li>
              <li>
                Specialists reserve the professional right to decline an opinion
                if uploaded diagnostic imaging is degraded, incomplete, or
                inconclusive.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                4
              </span>
              <span>Cancellation & Refund Policy</span>
            </h2>
            <div className="space-y-2 text-xs text-slate-600">
              <p>
                <strong>Teleconsultations:</strong> Cancellations made at least
                24 hours prior to the scheduled slot are eligible for a 100%
                refund. Cancellations within 24 hours or patient no-shows are
                subject to a nominal administrative fee.
              </p>
              <p>
                <strong>Care Concierge Packages ($99 / $499 tiers):</strong>{" "}
                Concierge facilitation fees cover coordinator case management,
                hospital RFQ dispatch, and visa invitation handling. They are
                fully refundable if requested prior to hospital quote dispatch.
              </p>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                5
              </span>
              <span>Governing Law & Dispute Jurisdiction</span>
            </h2>
            <p>
              These Terms shall be governed by and construed in accordance with
              the laws of the Republic of India. Any dispute, claim, or
              controversy arising out of or relating to these Terms or the use
              of MedBridge India services shall be subject to the exclusive
              jurisdiction of the competent courts located in{" "}
              <strong>New Delhi, India</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
