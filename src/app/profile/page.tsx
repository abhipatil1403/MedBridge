"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Building2,
  ShieldCheck,
  Mail,
  Phone,
  Globe2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Settings,
  Users,
  Clock,
  Sparkles,
  Download,
  Trash2,
  ShieldAlert,
  FileCheck,
  Info,
} from "lucide-react";
import { UserProfile } from "@/types/database";
import { EditorialDialog } from "@/components/editorial-dialog";
import { CurrencySelector } from "@/components/currency-selector";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/current-user")
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) {
          setProfile(data.profile);
        } else {
          router.push("/login");
        }
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch {
      router.push("/");
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/patient/export-data");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `medbridge_data_export_${profile?.id?.slice(0, 8) || "export"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export patient data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteRequest = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/patient/request-deletion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason:
            "Patient requested account and health records erasure from profile",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setDeleteSuccess(data.message);
      setShowDeleteModal(false);
    } catch (err: any) {
      setDeleteError(err.message || "Failed to submit request");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <Sparkles
            strokeWidth={1.35}
            className="w-8 h-8 text-[#0B5C4C] animate-spin mx-auto"
          />
          <p className="text-xs text-slate-500 font-semibold">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const isPatient = profile.role === "patient";
  const isProvider = profile.role === "provider_owner";
  const isStaff = [
    "coordinator",
    "case_manager",
    "compliance_reviewer",
    "admin",
    "local_partner",
  ].includes(profile.role);

  return (
    <div className="bg-[#FAFAF9] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Profile Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 text-[#0B5C4C] flex items-center justify-center font-medium text-2xl flex-shrink-0 border-t border-slate-200/80">
              {profile.full_name?.charAt(0) || "U"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-medium text-[#0B1F3A]">
                  {profile.full_name}
                </h1>
                <span className="bg-[#f0fdfa] text-[#0B5C4C] text-xs font-medium px-2.5 py-0.5 rounded-full border border-[#0B5C4C]/20 uppercase">
                  {profile.role.replace("_", " ")}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{profile.email}</p>
              <div className="flex items-center gap-3 pt-1 text-xs text-slate-400">
                <span>
                  Country:{" "}
                  <strong className="text-slate-700">
                    {profile.country || "International"}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Language:{" "}
                  <strong className="text-slate-700">
                    {profile.preferred_language || "English"}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 rounded-xl text-xs font-medium transition flex-shrink-0"
          >
            <LogOut strokeWidth={1.35} className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Dedicated Portal Quick Link */}
        <div className="bg-gradient-to-r from-[#0B1F3A] to-[#0B1F3A] text-white p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <span className="text-xs uppercase font-medium text-emerald-400 tracking-wider">
              Dedicated Workspace
            </span>
            <h3 className="text-base font-medium text-white">
              {isPatient
                ? "Patient Care Journey & Quotes Portal"
                : isProvider
                  ? "Hospital Provider Management Desk"
                  : isStaff
                    ? "Operations & Compliance Console"
                    : "Account Hub"}
            </h3>
            <p className="text-xs text-gray-300">
              Access active medical inquiries, visa status, hospital dispatches,
              and care coordination.
            </p>
          </div>

          <Link
            href={
              isPatient
                ? "/patient/cases"
                : isProvider
                  ? "/provider"
                  : profile.role === "compliance_reviewer"
                    ? "/compliance"
                    : profile.role === "local_partner"
                      ? "/partner"
                      : profile.role === "admin"
                        ? "/admin"
                        : "/ops/copilot"
            }
            className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl text-xs font-medium transition flex items-center justify-center gap-1.5 flex-shrink-0 shadow"
          >
            <span>Open Dedicated Portal</span>
            <ArrowRight strokeWidth={1.35} className="w-4 h-4" />
          </Link>
        </div>

        {/* ROLE SPECIFIC PANELS */}

        {/* Patient Panel */}
        {isPatient && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="font-medium text-sm text-slate-900 flex items-center gap-2">
                <Globe2 strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                <span>Medical Travel Preferences</span>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-slate-200/80">
                  <span className="text-slate-500">Display Currency:</span>
                  <CurrencySelector />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-200/80">
                  <span className="text-slate-500">Preferred Medical Hub:</span>
                  <span className="font-medium text-slate-900">
                    Delhi NCR & Gurgaon
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">Passport Nationality:</span>
                  <span className="font-medium text-slate-900">
                    {profile.country || "United Arab Emirates"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="font-medium text-sm text-slate-900 flex items-center gap-2">
                <Users strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                <span>Family Co-Deciders (AUTH-4)</span>
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Co-deciders have shared, authorized access to examine hospital
                quote breakdowns and discuss travel with coordinators.
              </p>
              <div className="p-3 space-y-1 border-t border-slate-200/80">
                <div className="font-medium text-slate-800">
                  Tariq Al-Mansoor (Spouse)
                </div>
                <div className="text-xs text-slate-500">
                  tariq@gmail.com · Authorized Co-Decider
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Provider Panel */}
        {isProvider && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <h3 className="font-medium text-sm text-slate-900 flex items-center gap-2">
              <Building2
                strokeWidth={1.35}
                className="w-4 h-4 text-[#0B5C4C]"
              />
              <span>Hospital Desk Credentials & Verification</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 border-t border-slate-200/80">
                <span className="text-slate-400 block text-xs">
                  Accreditation Status
                </span>
                <span className="font-medium text-emerald-700">
                  JCI & NABH Vetted
                </span>
              </div>
              <div className="p-3.5 border-t border-slate-200/80">
                <span className="text-slate-400 block text-xs">
                  Medical Visa SLA
                </span>
                <span className="font-medium text-slate-900">
                  &lt; 24h Invitation Guarantee
                </span>
              </div>
              <div className="p-3.5 border-t border-slate-200/80">
                <span className="text-slate-400 block text-xs">
                  Ethics Compliance
                </span>
                <span className="font-medium text-[#0B5C4C]">
                  IMC 2002 Compliant
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Staff & Logistics Panel */}
        {isStaff && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <h3 className="font-medium text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck
                strokeWidth={1.35}
                className="w-4 h-4 text-[#0B5C4C]"
              />
              <span>Operational Status & Dispatch Settings</span>
            </h3>
            <div className="flex items-center justify-between p-4 border-t border-slate-200/80">
              <div>
                <span className="font-medium text-slate-900 block text-xs">
                  Care Coordination Availability
                </span>
                <span className="text-slate-500 text-xs">
                  When online, new inquiries and phone triage calls route to
                  your desk.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsAvailable(!isAvailable)}
                className={`px-4 py-2 rounded-xl font-medium text-xs transition ${
                  isAvailable
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-gray-200 text-slate-700"
                }`}
              >
                {isAvailable ? "● Online & Available" : "○ Away / Busy"}
              </button>
            </div>
          </div>
        )}

        {/* DPDP Act 2023 & HIPAA Data Privacy & Governance */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 text-xs">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  strokeWidth={1.35}
                  className="w-4 h-4 text-[#0B5C4C]"
                />
                <h3 className="font-medium text-sm text-[#0B1F3A]">
                  Patient Privacy & Data Protection (India DPDP Act 2023 &
                  HIPAA)
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                As per the Digital Personal Data Protection Act 2023 and global
                healthcare privacy standards, you maintain sovereign control
                over your medical imaging, reports, identity documents, and
                communication logs.
              </p>
            </div>
            <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium text-xs border border-emerald-200 uppercase tracking-wide">
              Encrypted Vault
            </span>
          </div>

          {deleteSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2
                strokeWidth={1.35}
                className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5"
              />
              <div className="text-xs space-y-1">
                <p className="font-medium">Request Formally Registered</p>
                <p className="leading-relaxed">{deleteSuccess}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Download Data */}
            <div className="p-4 flex flex-col justify-between gap-3 border-t border-slate-200/80">
              <div className="space-y-1">
                <h4 className="font-medium text-slate-900 flex items-center gap-1.5">
                  <Download
                    strokeWidth={1.35}
                    className="w-4 h-4 text-[#0B5C4C]"
                  />
                  <span>Download Health Record Dossier (JSON)</span>
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Export a complete cryptographic archive of your profile,
                  active inquiries, hospital itemized quotes, teleconsultation
                  records, and communication timeline.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportData}
                disabled={exporting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-gray-100 text-slate-800 border border-slate-200/80 rounded-xl font-medium text-xs transition shadow-2xs disabled:opacity-50"
              >
                {exporting ? (
                  <>
                    <Sparkles
                      strokeWidth={1.35}
                      className="w-3.5 h-3.5 animate-spin text-[#0B5C4C]"
                    />
                    <span>Preparing Dossier...</span>
                  </>
                ) : (
                  <>
                    <Download
                      strokeWidth={1.35}
                      className="w-3.5 h-3.5 text-[#0B5C4C]"
                    />
                    <span>Download Dossier</span>
                  </>
                )}
              </button>
            </div>

            {/* Request Erasure */}
            <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-medium text-rose-900 flex items-center gap-1.5">
                  <Trash2
                    strokeWidth={1.35}
                    className="w-4 h-4 text-rose-600"
                  />
                  <span>Request Account & Medical Record Deletion</span>
                </h4>
                <p className="text-xs text-rose-700/80 leading-relaxed">
                  Exercise Section 12 Right to Erasure under the India DPDP Act
                  2023. Our Data Protection Officer initiates PII redaction and
                  clinical archival within 48 hours.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-medium text-xs transition shadow-2xs"
              >
                <ShieldAlert
                  strokeWidth={1.35}
                  className="w-3.5 h-3.5 text-rose-600"
                />
                <span>Request Erasure</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <EditorialDialog
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        busy={deleting}
        title="Request data erasure"
      >
        <p className="mb-6 text-sm text-slate-500">
          Your request will be reviewed by the compliance team. You’ll receive
          an update on the outcome.
        </p>{" "}
        {deleteError && (
          <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200 text-center">
            {deleteError}
          </p>
        )}
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setShowDeleteModal(false)}
            className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-slate-700 font-medium text-xs rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteRequest}
            disabled={deleting}
            className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow"
          >
            {deleting ? (
              <>
                <Sparkles
                  strokeWidth={1.35}
                  className="w-3.5 h-3.5 animate-spin"
                />
                <span>Submitting...</span>
              </>
            ) : (
              <span>Confirm Erasure</span>
            )}
          </button>
        </div>
      </EditorialDialog>
    </div>
  );
}
