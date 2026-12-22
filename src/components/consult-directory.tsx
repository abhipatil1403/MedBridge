"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";

import { useState } from "react";
import Link from "@/components/workspace-link";
import type { Doctor } from "@/types/database";
import { SpecialistRow } from "./public-cards";
import { ConsultBookingModal } from "./consult-booking-modal";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function ConsultDirectory({
  doctors,
  initialDoctorId = "",
  written = false,
}: {
  doctors: Doctor[];
  initialDoctorId?: string;
  written?: boolean;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [selected, setSelected] = useState<Doctor | null>(
    doctors.find((d) => d.id === initialDoctorId) || null,
  );
  const [open, setOpen] = useState(!!selected);
  useRealtimeSync(["doctors", "hospitals"]);
  const filtered = doctors.filter(
    (d) =>
      (!specialty || d.specialty === specialty) &&
      [d.full_name, d.specialty, d.hospital_affiliation_name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="editorial-page">
      <header className="mb-10 grid items-end gap-8 lg:grid-cols-2">
        <div>
          <p className="editorial-eyebrow">
            {written ? uiLabel("A second perspective") : uiLabel("Meet your specialist")}
          </p>
          <PageHeading className="editorial-title">
            {written
              ? uiLabel("Clarity before your next step.")
              : uiLabel("Start with a conversation.")}
          </PageHeading>
          <p className="mt-5 text-slate-500">
            {written
              ? uiLabel("Share your reports for a written specialist opinion.")
              : uiLabel("Request a video consultation before you travel.")}
          </p>
        </div>
        <p className="text-sm text-slate-500">
          {written ? (
            <>
              Written-review scope, fee and delivery date are confirmed by the
              selected provider before you commit.
            </>
          ) : (
            "Fees shown are from the specialist catalog. Your preferred time is confirmed by the provider."
          )}
        </p>
      </header>
      <div className="mb-6 grid gap-4 border-y border-slate-200/80 py-5 sm:grid-cols-2">
        <label className="text-sm">
          <UiCopy value="Find a specialist"/>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={uiLabel("Name, hospital or specialty")}
            className="editorial-field mt-2"
          />
        </label>
        <label className="text-sm">
          <UiCopy value="Specialty"/>
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="editorial-field mt-2"
          >
            <option value="">All specialties</option>
            {[...new Set(doctors.map((d) => d.specialty))].sort().map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-sm text-slate-500" aria-live="polite">
        {filtered.length} <UiCopy value="specialists"/>
      </p>
      {filtered.map((d) => (
        <div key={d.id}>
          {written ? (
            <div className="flex items-center justify-between gap-5 border-b border-slate-200/80 py-6">
              <div>
                <Link
                  className="text-lg font-medium"
                  href={"/doctors/" + d.slug}
                >
                  {d.full_name}
                </Link>
                <p className="mt-2 text-sm text-slate-500">
                  {d.specialty} · {d.qualifications}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {d.hospital_affiliation_name}
                </p>
              </div>
              <button
                className="shrink-0 text-sm text-[#0B5C4C]"
                onClick={() => {
                  setSelected(d);
                  setOpen(true);
                }}
              >
                <UiCopy value="Request opinion"/> <ActionArrow />
              </button>
            </div>
          ) : (
            <SpecialistRow doctor={d} />
          )}
        </div>
      ))}
      {!filtered.length && (
        <p className="py-16 text-slate-500"><UiCopy value="No matching specialists."/></p>
      )}
      <ConsultBookingModal
        isOpen={open}
        onClose={() => setOpen(false)}
        consultType={written ? "written_opinion" : "video"}
        doctor={selected}
      />
    </div>
  );
}
