import { PageHeading } from "@/components/page-heading";
import Link from "@/components/workspace-link";
import {
  ShieldCheck,
  Lock,
  FileText,
  Globe2,
  AlertCircle,
  ArrowLeft,
  Building2,
  PhoneCall,
} from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title:
    "Privacy Policy & Data Protection (DPDP Act 2023 & HIPAA) | MedBridge India",
  description:
    "Understand how MedBridge India safeguards patient medical records, diagnostic imaging, and personal data under India DPDP Act 2023 and HIPAA privacy standards.",
};

export default function PrivacyPolicyPage() {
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
          <span className="text-slate-900 font-semibold">Privacy Policy</span>
        </div>

        {/* Hero Header */}
        <div className="border-t border-slate-200/80 pt-8 sm:pt-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-[#0B5C4C] text-xs font-medium uppercase tracking-wider border-t border-slate-200/80">
            <ShieldCheck strokeWidth={1.35} className="w-3.5 h-3.5" />
            <span>DPDP Act 2023 & HIPAA Compliant</span>
          </div>
          <PageHeading className="text-3xl sm:text-4xl font-medium text-[#0B1F3A] tracking-tight">
            Patient Privacy Policy & Health Data Protection
          </PageHeading>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            Effective Date: November 20, 2026 · MedBridge India Technologies
            Pvt. Ltd., New Delhi, India.
          </p>
          <div className="pt-2 flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="border-r border-slate-200/80 pr-3">
              Data Fiduciary: MedBridge India
            </span>
            <span className="border-r border-slate-200/80 pr-3">
              Grievance Officer: privacy@medbridge.in
            </span>
            <span className="border-r border-slate-200/80 pr-3">
              Vault Encryption: AES-256
            </span>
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
              <span>Scope & Fiduciary Identity</span>
            </h2>
            <p>
              MedBridge India Technologies Pvt. Ltd. (&quot;MedBridge
              India&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;)
              functions as a digital healthcare discovery and cross-border
              medical travel facilitation platform. In accordance with the{" "}
              <strong>
                Digital Personal Data Protection Act, 2023 (India)
              </strong>{" "}
              and international healthcare data privacy principles (including
              the{" "}
              <strong>
                U.S. Health Insurance Portability and Accountability Act of 1996
                - HIPAA Privacy & Security Rules
              </strong>
              ), this Policy describes our practices regarding the processing,
              encryption, storage, and cross-border transmission of digital
              personal and health data.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                2
              </span>
              <span>Categories of Health Data Collected</span>
            </h2>
            <p>
              To prepare transparent surgical estimates, arrange virtual second
              opinions, and request hospital medical visa invitation letters, we
              process:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                <strong>Patient Identity & Travel Records:</strong> Full name,
                passport number, nationality, date of birth, companion traveler
                details, and arrival flight information.
              </li>
              <li>
                <strong>Clinical Diagnostics & Medical Records:</strong>{" "}
                Physician clinical summaries, DICOM imaging, MRI/CT scans,
                histopathology reports, echocardiograms, and blood panels.
              </li>
              <li>
                <strong>Financial & Payment Records:</strong> Billing address,
                receipt identifiers, and transactional logs (credit card numbers
                are processed exclusively by PCI-DSS Level 1 payment gateways
                and never stored on our servers).
              </li>
              <li>
                <strong>Communication Records:</strong> Encrypted chat messages,
                teleconsultation scheduling timestamps, WhatsApp triage logs,
                and patient care coordinator notes.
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
                Explicit Consent & Transmission to Accredited Hospitals
              </span>
            </h2>
            <p>
              Personal data is collected strictly upon the basis of explicit,
              itemized patient consent. When you submit a treatment inquiry,
              request hospital quotes, or upload medical records:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                Your clinical records are transmitted securely to the designated
                International Patient Department (IPD) of accredited hospitals
                (e.g., JCI & NABH centers) that you have shortlisted.
              </li>
              <li>
                No medical data is ever sold, rented, or monetized for
                commercial advertising or third-party profiling.
              </li>
              <li>
                Cross-border transfer of data is restricted exclusively to
                facilitating the medical opinion and visa invitation requested
                by the patient.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                4
              </span>
              <span>Security, Encryption & Supabase Storage Vault</span>
            </h2>
            <p>
              We implement state-of-the-art technological and organizational
              safeguards:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3.5 space-y-1 border-t border-slate-200/80">
                <span className="font-medium text-slate-900 block">
                  Encryption in Transit & At Rest
                </span>
                <p className="text-slate-500">
                  All data in transit is encrypted with TLS 1.3. Stored
                  documents in the file vault are encrypted with AES-256.
                </p>
              </div>
              <div className="p-3.5 space-y-1 border-t border-slate-200/80">
                <span className="font-medium text-slate-900 block">
                  Strict Role-Based Access Controls
                </span>
                <p className="text-slate-500">
                  Access is compartmentalized via Row-Level Security (RLS) so
                  only assigned coordinators and authorized doctors view
                  clinical files.
                </p>
              </div>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-xl font-medium text-[#0B1F3A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium flex items-center justify-center">
                5
              </span>
              <span>Your Statutory Rights under DPDP Act 2023</span>
            </h2>
            <p>
              Under Chapter III of the Digital Personal Data Protection Act,
              2023, data principals enjoy sovereign statutory rights:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
              <li>
                <strong>Right to Access & Portability:</strong> You may at any
                time download your complete medical inquiry dossier (JSON
                format) directly from your{" "}
                <Link
                  href="/profile"
                  className="text-[#0B5C4C] font-semibold underline"
                >
                  Profile page
                </Link>
                .
              </li>
              <li>
                <strong>Right to Correction & Erasure:</strong> You may request
                rectification of inaccurate records or complete erasure of your
                health profile and documents by submitting an in-app erasure
                request or contacting our Data Protection Officer.
              </li>
              <li>
                <strong>Right to Nominate:</strong> You may designate an
                authorized family co-decider to manage treatment coordination in
                the event of medical incapacitation.
              </li>
              <li>
                <strong>Right of Grievance Redressal:</strong> Grievances are
                addressed within 48 hours by our designated Data Protection
                Officer.
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3 pt-4 border-t border-slate-200/80">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              Data Protection Officer (DPO) Contact
            </h2>
            <p className="text-xs text-slate-600">
              For any privacy inquiries, data deletion requests, or DPDP Act
              compliance clarifications, please contact:
            </p>
            <div className="p-4 text-xs space-y-1 border-t border-slate-200/80">
              <p className="font-medium text-emerald-900">
                Data Protection Officer & Legal Redressal Cell
              </p>
              <p className="text-emerald-800">
                MedBridge India Technologies Pvt. Ltd.
              </p>
              <p className="text-emerald-700">
                Barakhamba Road, Connaught Place, New Delhi 110001, India
              </p>
              <p className="text-emerald-700">
                Email: <strong>privacy@medbridge.in</strong> · Phone: +91 11
                4084 4500
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
