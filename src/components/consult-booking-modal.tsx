"use client";
import {
  TranslatedText,
  LocalizedInput,
  LocalizedTextarea,
} from "@/components/translated-text";
import { uploadReport, responseJson } from "@/lib/report-upload";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Doctor } from "@/types/database";
import { PriceDisplay } from "./price-display";
import { EditorialDialog } from "./editorial-dialog";
import { SmartMedicalImage } from "./smart-image";
interface ConsultBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultType: "video" | "written_opinion";
  doctor?: Doctor | null;
  availableDoctors?: Doctor[];
}

const DEFAULT_DOC_IMG =
  "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400";

const POPULAR_COUNTRIES = [
  "United Arab Emirates",
  "Saudi Arabia",
  "Oman",
  "Kuwait",
  "Qatar",
  "United Kingdom",
  "United States",
  "Kenya",
  "Nigeria",
  "Bangladesh",
  "Uzbekistan",
  "Tanzania",
  "Ethiopia",
  "Canada",
  "Australia",
  "Other",
];

type TimezoneKey = "GST" | "EAT" | "WAT" | "GMT" | "IST";

const TIMEZONE_SLOTS: Record<TimezoneKey, { name: string; slots: string[] }> = {
  GST: {
    name: "GST · Dubai / Muscat (UTC+4)",
    slots: [
      "08:30 AM - 09:00 AM GST (Morning Slot)",
      "01:00 PM - 01:30 PM GST (Mid-Day Slot)",
      "04:30 PM - 05:00 PM GST (Prime Gulf Evening)",
      "07:00 PM - 07:30 PM GST (Night Slot)",
    ],
  },
  EAT: {
    name: "EAT (East Africa Time, UTC+3 - Nairobi, Addis Ababa, Kampala)",
    slots: [
      "07:30 AM - 08:00 AM EAT (Morning Slot)",
      "12:00 PM - 12:30 PM EAT (Afternoon Slot)",
      "03:30 PM - 04:00 PM EAT (Late Afternoon)",
      "06:00 PM - 06:30 PM EAT (Evening Slot)",
    ],
  },
  WAT: {
    name: "WAT (West Africa Time, UTC+1 - Lagos, Abuja, Accra)",
    slots: [
      "05:30 AM - 06:00 AM WAT (Early Morning)",
      "10:00 AM - 10:30 AM WAT (Morning Slot)",
      "01:30 PM - 02:00 PM WAT (Afternoon Slot)",
      "04:00 PM - 04:30 PM WAT (Late Afternoon Slot)",
    ],
  },
  GMT: {
    name: "UTC / GMT (UTC+0)",
    slots: [
      "04:30 AM - 05:00 AM GMT (Early Slot)",
      "09:00 AM - 09:30 AM GMT (Morning Slot)",
      "12:30 PM - 01:00 PM GMT (Lunchtime Slot)",
      "03:00 PM - 03:30 PM GMT (Afternoon Slot)",
    ],
  },
  IST: {
    name: "IST (India Standard Time, UTC+5:30 - New Delhi, Mumbai)",
    slots: [
      "10:00 AM - 10:30 AM IST (Morning Slot)",
      "02:30 PM - 03:00 PM IST (Afternoon Slot)",
      "06:00 PM - 06:30 PM IST (Evening / Gulf Friendly)",
      "08:30 PM - 09:00 PM IST (Night / US Friendly)",
    ],
  },
};

export function ConsultBookingModal({
  isOpen,
  onClose,
  consultType = "video",
  doctor: initialDoctor,
  availableDoctors = [],
}: ConsultBookingModalProps) {
  const router = useRouter();
  const [selectedDocId, setSelectedDocId] = useState<string>(
    initialDoctor?.id || "",
  );
  const currentDoctor =
    (selectedDocId
      ? availableDoctors.find((d) => d.id === selectedDocId)
      : null) || initialDoctor;

  // Form Fields
  const [patientName, setPatientName] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientCountry, setPatientCountry] = useState("United Arab Emirates");
  const [selectedTimezone, setSelectedTimezone] = useState<TimezoneKey>("GST");
  const [slotDate, setSlotDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [slotTime, setSlotTime] = useState(TIMEZONE_SLOTS.GST.slots[0]);
  const [medicalQuestion, setMedicalQuestion] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [complianceAgreed, setComplianceAgreed] = useState(true);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCase, setConfirmedCase] = useState<{
    id: string;
    number: string;
  } | null>(null);

  const isVideo = consultType === "video";
  const consultFeeUsd = isVideo
    ? (currentDoctor?.teleconsult_fee_usd ?? null)
    : 119;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!complianceAgreed) {
      setErrorMsg("Please accept the teleconsultation compliance terms.");
      return;
    }

    if (!medicalQuestion.trim()) {
      setErrorMsg("Please describe your medical condition or question.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Create case & consultation record
      const res = await fetch("/api/cases/book-consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultType,
          doctorId: currentDoctor?.id || null,
          doctorName: currentDoctor?.full_name || "Senior Specialist",
          doctorSpecialty: currentDoctor?.specialty || "General Specialist",
          doctorCity: currentDoctor?.city || "Delhi NCR",
          hospitalId: currentDoctor?.primary_hospital_id || null,
          hospitalName: currentDoctor?.hospital_affiliation_name || null,
          teleconsultFeeUsd: consultFeeUsd,
          slotDate: isVideo ? slotDate : "Written review requested",
          slotTime: isVideo ? slotTime : "Written Report Delivery",
          patientName: patientName || "International Patient",
          patientEmail,
          patientPhone: patientPhone || "",
          patientCountry,
          conditionNotes: medicalQuestion,
        }),
      });

      const data = await responseJson(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to book consultation");
      }

      const caseId = data.caseId;
      const caseNumber = data.caseNumber;

      // 2. If file is selected, upload to case-vault
      if (selectedFile && caseId) {
        try {
          await uploadReport(selectedFile, caseId);
        } catch (uploadErr) {
          setErrorMsg(
            "Request created. Upload your report again from the case tracker.",
          );
        }
      }

      setConfirmedCase({ id: caseId, number: caseNumber });
    } catch (err: any) {
      setErrorMsg(
        err.message || "Failed to submit consultation. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EditorialDialog
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      title={
        confirmedCase
          ? "Request received"
          : isVideo
            ? "Book a video consultation"
            : "Request a written opinion"
      }
    >
      {errorMsg && (
        <p role="alert" className="mb-5 text-sm text-red-700">
          {errorMsg}
        </p>
      )}
      {confirmedCase ? (
        <div className="space-y-5">
          <p className="text-slate-500">
            <TranslatedText
              text={
                "Your consultation request is saved. The care team will confirm availability."
              }
            />
          </p>
          <p className="text-xl font-medium">{confirmedCase.number}</p>
          <button
            className="editorial-button"
            onClick={() => {
              onClose();
              router.push("/patient/cases/" + confirmedCase.id);
            }}
          >
            <TranslatedText text={"Track your case →"} />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {availableDoctors.length > 0 && (
            <label className="block text-sm">
              <TranslatedText text={"Specialist"} />
              <select
                required
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="editorial-field mt-2"
              >
                <option value="">
                  <TranslatedText text={"Choose specialist"} />
                </option>
                {availableDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} · {d.specialty}
                  </option>
                ))}
              </select>
            </label>
          )}
          {currentDoctor && (
            <div className="flex items-center gap-4 border-b border-slate-200/80 pb-5">
              <SmartMedicalImage
                src={currentDoctor.image_url}
                alt={currentDoctor.full_name}
                entityType="doctor"
                wrapperClassName="h-14 w-14 shrink-0 rounded-full"
              />
              <div>
                <p className="font-medium">{currentDoctor.full_name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {currentDoctor.specialty}
                </p>
              </div>
              <div className="ml-auto text-sm">
                {consultFeeUsd != null ? (
                  <PriceDisplay amountUsd={consultFeeUsd} size="sm" />
                ) : (
                  "Fee on request"
                )}
              </div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <TranslatedText text={"Full name"} />
              <LocalizedInput
                required
                maxLength={160}
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                autoComplete="name"
                className="editorial-field mt-2"
              />
            </label>
            <label className="text-sm">
              <TranslatedText text={"Email"} />
              <LocalizedInput
                required
                type="email"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                autoComplete="email"
                className="editorial-field mt-2"
              />
            </label>
            <label className="text-sm">
              <TranslatedText text={"Phone"} />
              <LocalizedInput
                required
                type="tel"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                autoComplete="tel"
                className="editorial-field mt-2"
              />
            </label>
            <label className="text-sm">
              <TranslatedText text={"Country"} />
              <select
                value={patientCountry}
                onChange={(e) => setPatientCountry(e.target.value)}
                className="editorial-field mt-2"
              >
                {POPULAR_COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          {isVideo && (
            <fieldset className="space-y-4 border-y border-slate-200/80 py-5">
              <legend className="text-sm">
                <TranslatedText
                  text={"Preferred time · subject to confirmation"}
                />
              </legend>
              <label className="block text-sm">
                <TranslatedText text={"Timezone"} />
                <select
                  value={selectedTimezone}
                  onChange={(e) => {
                    const v = e.target.value as TimezoneKey;
                    setSelectedTimezone(v);
                    setSlotTime(TIMEZONE_SLOTS[v].slots[0]);
                  }}
                  className="editorial-field mt-2"
                >
                  {Object.entries(TIMEZONE_SLOTS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm">
                  <TranslatedText text={"Date"} />
                  <LocalizedInput
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="editorial-field mt-2"
                  />
                </label>
                <label className="text-sm">
                  <TranslatedText text={"Preferred time"} />
                  <select
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="editorial-field mt-2"
                  >
                    {TIMEZONE_SLOTS[selectedTimezone].slots.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
            </fieldset>
          )}
          <label className="block text-sm">
            <TranslatedText text={"Your question"} />
            <LocalizedTextarea
              required
              value={medicalQuestion}
              onChange={(e) => setMedicalQuestion(e.target.value)}
              rows={3}
              className="editorial-field mt-2"
            />
          </label>
          <label className="block text-sm">
            <TranslatedText text={"Medical report (optional)"} />
            <LocalizedInput
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                if (file && file.size > 20 * 1024 * 1024) {
                  setErrorMsg("Choose a report smaller than 20 MB");
                  e.target.value = "";
                  setSelectedFile(null);
                  return;
                }
                setSelectedFile(file);
                setErrorMsg(null);
              }}
              className="mt-3 block w-full text-sm"
            />
          </label>
          <label className="flex items-start gap-3 text-sm text-slate-500">
            <LocalizedInput
              type="checkbox"
              checked={complianceAgreed}
              onChange={(e) => setComplianceAgreed(e.target.checked)}
              className="mt-1"
              required
            />
            <TranslatedText
              text={
                "I consent to sharing these details with the care team. This service is not for emergencies."
              }
            />
          </label>
          <button
            disabled={submitting || !currentDoctor}
            className="editorial-button w-full"
          >
            {submitting ? "Saving request…" : "Request consultation →"}
          </button>
        </form>
      )}
    </EditorialDialog>
  );
}
