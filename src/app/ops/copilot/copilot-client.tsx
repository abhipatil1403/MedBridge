"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { notify } from "@/components/feedback";

import { useState } from "react";
import Link from "@/components/workspace-link";
import { PriceDisplay } from "@/components/price-display";
import {
  PhoneCall,
  Bot as Sparkles,
  RefreshCw,
  Building2,
  UserSquare2,
  Clock,
  ArrowRight,
  CheckCircle2,
} from "@/components/ui-icons";

const SAMPLE_NOTES = [
  {
    label: "Cardiac CABG (Oman)",
    text: "Caller Tariq Al-Balushi calling on behalf of his 59yo father in Muscat. Father diagnosed with severe 3-vessel coronary artery disease. Angiography done last week. Looking for bypass surgery in Delhi or Gurgaon. Speaks Arabic and basic English. Budget around $6,000 to $8,000 USD. Wants surgery within 2 weeks if medical visa can be expedited.",
  },
  {
    label: "Robotic Knee (Dubai)",
    text: "Patient Fatima Zahra, 64yo female from Dubai. Severe grade 4 bilateral knee osteoarthritis, difficulty walking 50 meters. Prior steroid injections failed. Wants robotic total knee replacement in Delhi. Companion daughter traveling with her. Budget approx $9,000 USD.",
  },
  {
    label: "Liver Transplant (Kenya)",
    text: "Inquiry from Nairobi, Kenya. Patient Samuel Ochieng, 42yo male with end-stage liver disease secondary to NASH. Brother is willing living donor (O+). Needs donor-recipient workup and authorization assistance in India. Budget $32,000 USD.",
  },
];

export function OpsCopilotClient() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [patientName, setPatientName] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [rawNotes, setRawNotes] = useState(SAMPLE_NOTES[0].text);
  const [loading, setLoading] = useState(false);
  const [brief, setBrief] = useState<any>(null);
  const [creatingCase, setCreatingCase] = useState(false);
  const [createdCase, setCreatedCase] = useState<any>(null);

  const handleSynthesize = async () => {
    if (!rawNotes.trim() || loading) return;
    setLoading(true);
    setCreatedCase(null);
    try {
      const res = await fetch("/api/ai/ops-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNotes, createCase: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Copilot failed");
      if (data.brief) setBrief(data.brief);
    } catch (e: any) {
      notify("Error running copilot: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCase = async () => {
    if (!brief || creatingCase) return;
    setCreatingCase(true);
    try {
      const res = await fetch("/api/ai/ops-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawNotes,
          createCase: true,
          patientName,
          patientEmail,
          patientPhone,
        }),
      });
      const data = await res.json();
      if (data.brief?.created_case) {
        setCreatedCase(data.brief.created_case);
      }
    } catch (e: any) {
      notify("Error creating case: " + e.message);
    } finally {
      setCreatingCase(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left Column (50%): Call notes Input */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0B5C4C]/10 text-[#0B5C4C] flex items-center justify-center">
              <PhoneCall strokeWidth={1.35} className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-medium text-sm text-[#0B1F3A]"><UiCopy value="Call notes"/></h3>
              <p className="text-sm text-slate-400">
                <UiCopy value="Turn your call notes into a case summary."/>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_NOTES.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setRawNotes(sample.text)}
              className="text-sm bg-[#FAFAF9] hover:border-[#0B5C4C] text-[#0B1F3A] px-2.5 py-1 rounded-lg border border-slate-200/80 font-medium cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <textarea
          rows={11}
          value={rawNotes}
          onChange={(e) => setRawNotes(e.target.value)}
          placeholder={uiLabel("Paste raw phone or WhatsApp call transcript...")}
          className="w-full bg-[#FAFAF9] border border-slate-200/80 rounded-xl p-3.5 text-sm text-[#0B1F3A] leading-relaxed focus:border-[#0B5C4C] focus:outline-none"
        />

        <button
          type="button"
          onClick={handleSynthesize}
          disabled={loading || !rawNotes.trim()}
          className="w-full bg-[#0B5C4C] hover:bg-[#0B5C4C] disabled:opacity-50 text-white py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw strokeWidth={1.35} className="w-4 h-4 animate-spin" />
              <span><UiCopy value="Synthesizing Overview..."/></span>
            </>
          ) : (
            <>
              <Sparkles strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Prepare case summary"/></span>
            </>
          )}
        </button>
      </div>

      {/* Right Column (50%): Real-Time Structured Brief, Tags, Matched Hospitals & 1-Click Staging */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5">
        {brief ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] px-2 py-0.5 text-sm font-medium uppercase">
                    <UiCopy value="Structured Brief"/>
                  </span>
                  <span className="text-sm font-mono text-slate-400 inline-flex items-center gap-1">
                    <Clock
                      strokeWidth={1.35}
                      className="w-3 h-3 text-[#0B5C4C]"
                    />
                    {brief.processing_time_ms}<UiCopy value="ms"/>
                  </span>
                </div>
                <h3 className="text-base font-medium text-[#0B1F3A] mt-1">
                  {brief.patient_name || "International Patient"} (
                  {brief.country || "International"})
                </h3>
              </div>

              <span className="rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#9A6B11] text-sm font-medium px-2 py-0.5 uppercase">
                {brief.urgency_level || "Routine"}
              </span>
            </div>

            <div className="p-3 text-sm text-[#0B1F3A] leading-relaxed border-t border-slate-200/80">
              {brief.condition_summary}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
              <div className="p-2.5 border-t border-slate-200/80">
                <span className="text-sm text-slate-400 block"><UiCopy value="Specialty"/></span>
                <span className="font-medium text-[#0B1F3A]">
                  {brief.target_specialty}
                </span>
              </div>
              <div className="p-2.5 border-t border-slate-200/80">
                <span className="text-sm text-slate-400 block"><UiCopy value="Hub City"/></span>
                <span className="font-medium text-[#0B1F3A]">
                  {brief.preferred_city || "Delhi"}
                </span>
              </div>
              <div className="p-2.5 border-t border-slate-200/80">
                <span className="text-sm text-slate-400 block"><UiCopy value="Budget"/></span>
                <PriceDisplay
                  amount={brief.budget_min_usd || 4000}
                  maxAmount={brief.budget_max_usd || 8000}
                  size="xs"
                  className="text-[#0B5C4C]"
                />
              </div>
              <div className="p-2.5 border-t border-slate-200/80">
                <span className="text-sm text-slate-400 block"><UiCopy value="Language"/></span>
                <span className="font-medium text-[#0B1F3A]">
                  {brief.language || "English"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 space-y-1.5 border-t border-slate-200/80">
                <div className="font-medium text-[#0B1F3A] flex items-center gap-1.5">
                  <Building2
                    strokeWidth={1.35}
                    className="w-3.5 h-3.5 text-[#0B5C4C]"
                  />
                  <span><UiCopy value="Matched Hospitals"/></span>
                </div>
                <ul className="space-y-1 text-sm text-slate-600">
                  {brief.matched_hospitals?.map((h: any) => (
                    <li key={h.id} className="truncate">
                      • <strong className="text-[#0B1F3A]">{h.name}</strong> (
                      {h.city})
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 space-y-1.5 border-t border-slate-200/80">
                <div className="font-medium text-[#0B1F3A] flex items-center gap-1.5">
                  <UserSquare2
                    strokeWidth={1.35}
                    className="w-3.5 h-3.5 text-[#0B5C4C]"
                  />
                  <span><UiCopy value="Matched Specialists"/></span>
                </div>
                <ul className="space-y-1 text-sm text-slate-600">
                  {brief.matched_doctors?.map((d: any) => (
                    <li key={d.id} className="truncate flex items-center gap-1">
                      •{" "}
                      <strong className="text-[#0B1F3A]">{d.full_name}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  label: "Patient name",
                  value: patientName,
                  set: setPatientName,
                  type: "text",
                },
                {
                  label: "Email",
                  value: patientEmail,
                  set: setPatientEmail,
                  type: "email",
                },
                {
                  label: "Phone",
                  value: patientPhone,
                  set: setPatientPhone,
                  type: "tel",
                },
              ].map((f) => (
                <label key={f.label} className="text-sm text-slate-600">
                  {f.label}
                  <input
                    type={f.type}
                    required
                    value={f.value}
                    onChange={(e) => f.set(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200/80 p-2 text-base"
                  />
                </label>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-sm text-slate-500">
                <UiCopy value="Action:"/>{" "}
                <strong className="text-[#0B1F3A]">
                  {brief.suggested_action ||
                    "Stage quote requests & request scans"}
                </strong>
              </span>

              {createdCase ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#0B5C4C] inline-flex items-center gap-1">
                    <CheckCircle2 strokeWidth={1.35} className="w-4 h-4" />
                    {createdCase.case_number}
                  </span>
                  <Link
                    href="/ops/cases"
                    className="bg-[#0B5C4C] text-white px-3.5 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    <UiCopy value="Open Pipeline"/>
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateCase}
                  disabled={
                    creatingCase ||
                    !patientName.trim() ||
                    !patientEmail.trim() ||
                    !patientPhone.trim()
                  }
                  className="bg-[#0B1F3A] hover:bg-[#0B5C4C] text-white px-4 py-2 rounded-lg font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {creatingCase
                      ? uiLabel("Staging...")
                      : "Create Case & Stage quote requests"}
                  </span>
                  <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center space-y-2 text-slate-400">
            <Sparkles
              strokeWidth={1.35}
              className="w-8 h-8 text-[#0B5C4C]/40"
            />
            <div className="font-medium text-sm text-[#0B1F3A]">
              <UiCopy value="Structured Brief Preview"/>
            </div>
            <p className="text-sm max-w-xs text-slate-500">
              <UiCopy value="Synthesize raw phone notes on the left to extract clinical tags, matched hospitals, and stage a live case."/>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
