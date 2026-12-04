import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PartnerClient } from "./partner-client";
import { PortalShell } from "@/components/portal-shell";
import { Lock } from "lucide-react";

export const revalidate = 0; // Dynamic partner portal

export default async function PartnerPortalPage() {
  const actor = await requireRole(["local_partner", "admin"]);
  // Transport fields only; never join cases or patient profiles.
  const { data: tasks, error: tasksError } = await supabaseAdmin
    .from("logistics_tasks")
    .select(
      "id,case_id,partner_id,task_type,patient_display_name,city,language_required,scheduled_at,flight_number,terminal,hotel,payout_amount_usd,status,created_at",
    )
    .eq("partner_id", actor.id)
    .order("scheduled_at", { ascending: true });
  if (tasksError)
    throw new Error("Could not load workspace information. Please try again.");

  return (
    <PortalShell
      role="local_partner"
      title="Ground Logistics & Concierge Dispatch"
      subtitle="Pickups, transfers and interpreters"
      actions={
        <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl text-sm text-purple-900 font-medium">
          <Lock strokeWidth={1.35} className="w-4 h-4 text-purple-700" />
          <span>DPDP Privacy Shield Active</span>
        </div>
      }
    >
      <PartnerClient
        initialTasks={(tasks || []).map((t) => ({
          ...t,
          patient_display_name: "Traveler " + t.id.slice(0, 8),
          pickup_or_venue_details: [
            "Flight: " + (t.flight_number || "Pending"),
            "Terminal: " + (t.terminal || "Pending"),
            "Hotel: " + (t.hotel || "Pending"),
          ].join(" · "),
        }))}
      />
    </PortalShell>
  );
}
