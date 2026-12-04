import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PartnerClient } from "./partner-client";
import { PortalShell } from "@/components/portal-shell";
import { Lock } from "lucide-react";

export const revalidate = 0; // Dynamic partner portal

export default async function PartnerPortalPage() {
  const actor = await requireRole(["local_partner", "admin"]);
  // Transport fields only; never join cases or patient profiles.
  let taskQuery = supabaseAdmin
    .from("logistics_tasks")
    .select(
      "id,case_id,partner_id,task_type,patient_display_name,city,language_required,scheduled_at,flight_number,terminal,hotel,payout_amount_usd,status,created_at",
    )
    .order("scheduled_at", { ascending: true });
  if (actor.role !== "admin") taskQuery = taskQuery.eq("partner_id", actor.id);
  const { data: tasks, error: tasksError } = await taskQuery;
  if (tasksError)
    throw new Error("Could not load workspace information. Please try again.");

  return (
    <PortalShell
      role="local_partner"
      title="Transport assignments"
      subtitle="Manage pickups, transfers and interpreter appointments."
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
