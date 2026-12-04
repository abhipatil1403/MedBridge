"use client";
import { TranslatedText } from "@/components/translated-text";
import { useState, type ReactNode } from "react";
import Link from "@/components/workspace-link";
import { ConsultBookingModal } from "./consult-booking-modal";
import { SmartMedicalImage } from "./smart-image";
import type { Doctor } from "@/types/database";
export function LandingInquiryButton({
  children,
  tier = "Assisted",
  procedure = "Care planning",
  secondary = false,
}: {
  children: ReactNode;
  tier?: "Assisted" | "Concierge";
  procedure?: string;
  secondary?: boolean;
}) {
  return (
    <button
      type="button"
      className={secondary ? "landing-button-secondary" : "landing-button"}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("open_quote_modal", { detail: { tier, procedure } }),
        )
      }
    >
      {children}
    </button>
  );
}
export function WrittenOpinionPreview({ doctors }: { doctors: Doctor[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Doctor | null>(null);
  return (
    <div className="landing-opinion-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h3 className="text-lg font-medium">
          <TranslatedText text={"A specialist's perspective"} />
        </h3>
        <span className="text-sm text-slate-500">
          <TranslatedText text={"Written review"} />
        </span>
      </div>
      <div className="space-y-2">
        {doctors.slice(0, 3).map((d) => (
          <button
            type="button"
            key={d.id}
            className="landing-opinion-doctor"
            onClick={() => {
              setSelected(d);
              setOpen(true);
            }}
          >
            <SmartMedicalImage
              src={d.image_url}
              alt={d.full_name}
              entityType="doctor"
              aspectRatio="square"
              wrapperClassName="h-14 w-14 rounded-full shrink-0"
            />
            <span className="min-w-0 text-left">
              <strong className="block text-base font-medium">
                {d.full_name}
              </strong>
              <span className="block text-sm text-slate-500 mt-1">
                {d.specialty}
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-5 text-sm leading-6 text-slate-500">
        <TranslatedText
          text={
            "Choose a specialist and share your reports. Your care team confirms review scope, fees and delivery."
          }
        />
      </p>
      <Link href="/second-opinion" className="landing-button mt-5 w-full">
        <TranslatedText text={"Choose your specialist"} />
      </Link>
      <ConsultBookingModal
        isOpen={open}
        onClose={() => setOpen(false)}
        consultType="written_opinion"
        doctor={selected}
      />
    </div>
  );
}
