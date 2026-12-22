import {UiCopy} from "@/components/ui-copy";
import { patientScope } from "@/lib/workflow";
import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Plane,
  Building2,
  Calendar,
  Plus as Sparkles,
} from "@/components/ui-icons";
import { CaseStage } from "@/types/database";
import { PortalShell } from "@/components/portal-shell";
import { PriceDisplay } from "@/components/price-display";
import { RealtimeAutoSync } from "@/components/realtime-auto-sync";
import { PortalActionButton } from "@/components/portal-action-button";

export const revalidate = 0; // Dynamic

const STAGE_LABELS: Record<
  CaseStage,
  { name: string; step: number; color: string }
> = {
  "1_new_inquiry": {
    name: "Inquiry Submitted",
    step: 1,
    color: "bg-blue-100 text-blue-800",
  },
  "2_qualification": {
    name: "Clinical Qualification",
    step: 2,
    color: "bg-indigo-100 text-indigo-800",
  },
  "3_options_shared": {
    name: "Options Shared",
    step: 3,
    color: "bg-purple-100 text-purple-800",
  },
  "4_quote_requested": {
    name: "Quote Requested",
    step: 4,
    color: "bg-amber-100 text-amber-800",
  },
  "5_quote_sent": {
    name: "Official Quote Sent",
    step: 5,
    color: "bg-emerald-100 text-emerald-800",
  },
  "6_booking_confirmed": {
    name: "Booking Confirmed",
    step: 6,
    color: "bg-teal-100 text-teal-800",
  },
  "7_travel_planning": {
    name: "Medical Visa & Travel",
    step: 7,
    color: "bg-cyan-100 text-cyan-800",
  },
  "8_in_treatment": {
    name: "In Hospital Treatment",
    step: 8,
    color: "bg-rose-100 text-rose-800",
  },
  "9_post_treatment_followup": {
    name: "Post-Treatment Followup",
    step: 9,
    color: "bg-orange-100 text-orange-800",
  },
  "10_closed": {
    name: "Care Journey Complete",
    step: 10,
    color: "bg-green-100 text-green-800",
  },
};

export default async function PatientCasesPage() {
  const scope = await patientScope();
  let query = supabaseAdmin
    .from("cases")
    .select(
      "*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)",
    )
    .order("created_at", { ascending: false });
  query = scope.patientId
    ? query.eq("patient_id", scope.patientId)
    : query.eq("guest_session_token", scope.guestToken!);
  const { data: cases, error: casesError } = await query;
  if (casesError)
    throw new Error("Could not load your cases. Please try again.");

  return (
    <PortalShell
      role="patient"
      title="My cases"
      subtitle="All your care requests, hospital quotes and next steps in one place."
      actions={
        <PortalActionButton
          action="inquiry"
          className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-1.5 transition "
        >
          <Sparkles strokeWidth={1.35} className="w-4 h-4" />
          <span><UiCopy value="New inquiry"/></span>
        </PortalActionButton>
      }
    >
      <RealtimeAutoSync
        tables={[
          "cases",
          "quotes",
          "teleconsultations",
          "case_messages",
          "logistics_tasks",
        ]}
      />
      <div className="space-y-4">
        {!!cases?.length && (
          <div className="workspace-stats" aria-label="Your case overview">
            <div><p><UiCopy value="Total care requests"/></p><strong>{cases.length}</strong></div>
            <div><p><UiCopy value="Active journeys"/></p><strong>{cases.filter(c => c.stage !== "10_closed").length}</strong></div>
            <div><p><UiCopy value="Completed journeys"/></p><strong>{cases.filter(c => c.stage === "10_closed").length}</strong></div>
            <div><p><UiCopy value="With a coordinator"/></p><strong>{cases.filter(c => !!c.assigned_coordinator_id).length}</strong></div>
          </div>
        )}
        {cases && cases.length > 0 ? (
          cases.map((c) => {
            const stageInfo =
              STAGE_LABELS[c.stage as CaseStage] ||
              STAGE_LABELS["1_new_inquiry"];
            return (
              <div
                key={c.id}
                className="patient-case-card portal-panel bg-white rounded-xl border border-slate-200/80 p-5 space-y-3.5 hover:border-[#0B5C4C]/40 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#0B5C4C]/10 text-[#0B5C4C] flex items-center justify-center">
                      <FileText strokeWidth={1.35} className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-sm text-[#0B1F3A]">
                          {c.case_number}
                        </h3>
                        <span
                          className={`text-sm font-semibold px-2 py-0.5 rounded-md ${stageInfo.color}`}
                        >
                          <UiCopy value="Stage"/> {stageInfo.step}/10: {stageInfo.name}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 font-medium">
                        {c.target_specialty} <UiCopy value="Care Pathway"/>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {c.assigned_coordinator_id && (
                      <div className="text-right hidden sm:block">
                        <div className="text-sm text-slate-400">
                          <UiCopy value="Coordinator"/>
                        </div>
                        <div className="text-sm font-semibold text-[#0B1F3A]">
                          {c.coordinator?.full_name || "Care team assigned"}
                        </div>
                      </div>
                    )}
                    <Link
                      href={`/patient/cases/${c.id}`}
                      className="bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition"
                    >
                      <span><UiCopy value="View case"/></span>
                      <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Summary & Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      <UiCopy value="Clinical Summary:"/>
                    </span>
                    <p className="font-medium text-slate-800 line-clamp-2">
                      {c.condition_summary}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      Destination & Budget:
                    </span>
                    <p className="font-semibold text-slate-800">
                      {c.preferred_cities?.join(", ") || "Not provided"}
                    </p>
                    <div className="text-slate-500 text-sm flex items-center gap-1 mt-0.5">
                      <span><UiCopy value="Target:"/></span>
                      {c.budget_min_usd != null ? (
                        <PriceDisplay
                          amount={c.budget_min_usd}
                          maxAmount={c.budget_max_usd ?? undefined}
                          className="font-semibold text-slate-700"
                        />
                      ) : (
                        <span><UiCopy value="Not provided"/></span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-0.5 font-medium">
                      <UiCopy value="Medical Visa Status:"/>
                    </span>
                    <div className="flex items-center gap-1.5 font-semibold text-[#0B5C4C]">
                      <Plane strokeWidth={1.35} className="w-3.5 h-3.5" />
                      <span className="uppercase text-sm">
                        {c.visa_invitation_status?.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="text-slate-400 text-sm mt-0.5">
                      <UiCopy value="Timeline:"/> {c.travel_timeline || "Pending Review"}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 text-slate-500 space-y-4">
            <div className="w-16 h-16 rounded-xl bg-[#f0fdfa] text-[#0B5C4C] flex items-center justify-center mx-auto">
              <FileText strokeWidth={1.35} className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-medium text-lg text-slate-900">
                <UiCopy value="Start Your Medical Journey"/>
              </h4>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                <UiCopy value="You do not have any active medical cases yet. Submit an inquiry to our care team to request hospital estimates and specialist matches."/>
              </p>
            </div>
            <PortalActionButton
              action="assistant"
              className="inline-flex items-center gap-2 bg-[#0B5C4C] hover:bg-[#0B5C4C] text-white px-5 py-2.5 rounded-xl font-medium text-sm transition "
            >
              <Sparkles strokeWidth={1.35} className="w-4 h-4" />
              <span><UiCopy value="Ask for help"/></span>
            </PortalActionButton>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
