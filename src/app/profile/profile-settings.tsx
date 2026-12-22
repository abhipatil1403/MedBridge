"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { notify } from "@/components/feedback";
import { FeedbackMessage } from "@/components/feedback";
import { PageHeading } from "@/components/page-heading";

import { useState } from "react";
import Link from "@/components/workspace-link";
import {
  Download,
  LayoutDashboard,
  LogOut,
  Users,
  ShieldCheck,
} from "@/components/ui-icons";
import type { UserProfile } from "@/types/database";
import { ROLE_HOMES } from "@/lib/auth-navigation";
import { EditorialDialog } from "@/components/editorial-dialog";
import { CurrencySelector } from "@/components/currency-selector";
import { responseJson } from "@/lib/http-response";
import { TimezonePreference } from "@/components/timezone-preference";
const ROLE_NAMES: Record<string, string> = {
  patient: "Patient",
  family_co_decider: "Family companion",
  provider_owner: "Hospital provider",
  coordinator: "Care coordinator",
  case_manager: "Case manager",
  compliance_reviewer: "Compliance reviewer",
  local_partner: "Ground partner",
  admin: "Administrator",
};
export function ProfileSettings({
  profile,
  hospitalName,
}: {
  profile: UserProfile;
  hospitalName: string | null;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [signingOut, setSigningOut] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const patient = profile.role === "patient";
  const dashboard = ROLE_HOMES[profile.role] || "/profile";
  const roleName = ROLE_NAMES[profile.role] || "Account";
  const details = [
    ["Full name", profile.full_name],
    ["Email", profile.email],
    ["Phone", profile.phone],
    ["Country", profile.country],
    ["Preferred language", profile.preferred_language],
    ...(hospitalName ? [["Hospital affiliation", hospitalName]] : []),
  ];
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        throw new Error("Sign out could not be completed. Please try again.");
      window.location.replace("/login");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Please try signing out again.",
      );
      setSigningOut(false);
    }
  }
  async function exportData() {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      const response = await fetch("/api/patient/export-data");
      if (!response.ok) await responseJson(response);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `medbridge-records-${profile.id.slice(0, 8)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify("Your records have been downloaded.", "success");
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Your records could not be exported. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }
  async function requestDeletion() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await responseJson(
        await fetch("/api/patient/request-deletion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason:
              "Account holder requested a review of account and record deletion.",
          }),
        }),
      );
      setDeleteMessage(result.message);
      setShowDelete(false);
    } catch (e) {
      setDeleteError(
        e instanceof Error
          ? e.message
          : "Your request could not be saved. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }
  return (
    <div className="profile-settings editorial-page">
      <header className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-10 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="editorial-eyebrow">Account & preferences</p>
          <PageHeading className="editorial-title">Your account.</PageHeading>
          <p className="mt-5 text-base text-slate-500">
            <UiCopy value="Your contact details, personal preferences and care workspace, together."/>
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-slate-200/80 bg-white px-5 py-2.5 text-sm text-slate-600 hover:border-slate-400 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          {signingOut ? uiLabel("Signing out…") : uiLabel("Sign out")}
        </button>
      </header>
      {error && (
        <FeedbackMessage
          role="alert"
          className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </FeedbackMessage>
      )}
      <div className="grid gap-12 pt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="account-details-title">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <h2
                id="account-details-title"
                className="text-2xl font-medium tracking-tight"
              >
                <UiCopy value="Personal details"/>
              </h2>
              <span className="rounded-full border border-slate-200/80 px-3 py-1 text-sm text-slate-500">
                {roleName}
              </span>
            </div>
            <dl className="divide-y divide-slate-200/70 border-y border-slate-200/70">
              {details.map(([label, value]) => (
                <div
                  key={label}
                  className="grid gap-1 py-5 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-6"
                >
                  <dt className="text-sm text-slate-500">{label}</dt>
                  <dd className="break-words text-base text-[#0B1F3A]">
                    {value?.trim() || "Not provided"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="display-preferences-title">
            <h2
              id="display-preferences-title"
              className="text-2xl font-medium tracking-tight"
            >
              <UiCopy value="Display preferences"/>
            </h2>
            <div className="mt-6 flex items-center justify-between gap-5 border-y border-slate-200/70 py-5">
              <div>
                <h3 className="text-base font-medium"><UiCopy value="Display currency"/></h3>
                <p className="mt-1 text-sm text-slate-500">
                  <UiCopy value="Use your preferred currency when comparing estimates."/>
                </p>
              </div>
              <CurrencySelector />
            </div>
            <TimezonePreference initial={profile.timezone} />
          </section>
          {patient && (
            <section aria-labelledby="your-records-title">
              <div className="flex items-center gap-2 text-[#0B5C4C]">
                <ShieldCheck className="h-5 w-5" />
                <h2
                  id="your-records-title"
                  className="text-2xl font-medium tracking-tight text-[#0B1F3A]"
                >
                  Your data & records
                </h2>
              </div>
              <div className="profile-vault-card">
                <div>
                  <h3 className="font-medium"><UiCopy value="Your private report vault"/></h3>
                  <p className="mt-2 text-sm text-slate-600">
                    <UiCopy value="Keep reports organised and reuse them when requesting care or booking a consultation."/>
                  </p>
                </div>
                <Link
                  href="/profile/reports"
                  className="editorial-button-outline"
                >
                  <UiCopy value="Open report vault"/> <ActionArrow />
                </Link>
              </div>
              <div className="mt-6 space-y-7 border-t border-slate-200/70 pt-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="max-w-md">
                    <h3 className="text-base font-medium">
                      <UiCopy value="Download your records"/>
                    </h3>
                    <p className="mt-2 text-base text-slate-500">
                      <UiCopy value="Export your account information and available case records as a JSON file."/>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={exportData}
                    disabled={exporting}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200/80 bg-white px-5 py-2.5 text-sm hover:border-[#0B5C4C] disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {exporting ? uiLabel("Preparing download…") : uiLabel("Download records")}
                  </button>
                </div>
                <div className="flex flex-col justify-between gap-4 border-t border-slate-200/70 pt-7 sm:flex-row sm:items-center">
                  <div className="max-w-md">
                    <h3 className="text-base font-medium">
                      <UiCopy value="Request account deletion"/>
                    </h3>
                    <p className="mt-2 text-base text-slate-500">
                      <UiCopy value="Ask the care team to review deletion of your account and saved records."/>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError("");
                      setShowDelete(true);
                    }}
                    className="min-h-11 shrink-0 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm text-rose-700 hover:bg-rose-50"
                  >
                    <UiCopy value="Request deletion"/>
                  </button>
                </div>
                {deleteMessage && (
                  <FeedbackMessage
                    role="status"
                    className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#0B5C4C]"
                  >
                    {deleteMessage}
                  </FeedbackMessage>
                )}
              </div>
            </section>
          )}
        </div>
        <aside className="space-y-10">
          <section
            className="rounded-xl border border-[#0B5C4C]/15 bg-[#F1F7F4] p-7"
            aria-labelledby="your-workspace-title"
          >
            <LayoutDashboard className="mb-5 h-6 w-6 text-[#0B5C4C]" />
            <h2
              id="your-workspace-title"
              className="text-2xl font-medium tracking-tight"
            >
              <UiCopy value="Your dashboard"/>
            </h2>
            <p className="mt-3 text-base text-slate-600">
              {patient
                ? uiLabel("Follow your inquiries, hospital quotes, appointments and travel plans.")
                : uiLabel("Return to the workspace assigned to your account.")}
            </p>
            <Link href={dashboard} className="editorial-button mt-6 w-full">
              <UiCopy value="Open dashboard"/>
            </Link>
            <p className="mt-4 text-sm text-slate-500">
              {profile.is_active ? uiLabel("Active account") : uiLabel("Inactive account")} ·{" "}
              {roleName}
            </p>
          </section>
          {patient && (
            <section
              aria-labelledby="companion-support-title"
              className="border-t border-slate-200/70 pt-7"
            >
              <Users className="mb-4 h-5 w-5 text-[#0B5C4C]" />
              <h2
                id="companion-support-title"
                className="text-xl font-medium tracking-tight"
              >
                Family & companion support
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-500">
                <UiCopy value="Companion requests are managed for each case. Open a case and choose Companion support to ask your care team to review your companion’s details and consent."/>
              </p>
              <Link
                href="/patient/cases"
                className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-[#0B5C4C] underline decoration-[#0B5C4C]/30 underline-offset-4"
              >
                <UiCopy value="Manage case support"/>
              </Link>
            </section>
          )}
        </aside>
      </div>
      <EditorialDialog
        open={showDelete}
        onClose={() => setShowDelete(false)}
        busy={deleting}
        title="Request account deletion"
      >
        <p className="mb-6 text-base text-slate-500">
          <UiCopy value="This sends a review request to the care team. Your account and saved records remain available while it is reviewed."/>
        </p>
        {deleteError && (
          <FeedbackMessage
            role="alert"
            className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            {deleteError}
          </FeedbackMessage>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setShowDelete(false)}
            className="rounded-full border border-slate-200 px-5 py-2.5 text-sm disabled:opacity-50"
          >
            <UiCopy value="Cancel"/>
          </button>
          <button
            type="button"
            onClick={requestDeletion}
            disabled={deleting}
            className="rounded-full bg-rose-700 px-5 py-2.5 text-sm text-white disabled:opacity-50"
          >
            {deleting ? uiLabel("Sending request…") : uiLabel("Send deletion request")}
          </button>
        </div>
      </EditorialDialog>
    </div>
  );
}
