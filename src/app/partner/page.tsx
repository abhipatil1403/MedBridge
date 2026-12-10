import { requireRole } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PartnerClient } from "./partner-client";
import { PortalShell } from "@/components/portal-shell";
import { Lock } from "@/components/ui-icons";
import { redirect } from "next/navigation";

export const revalidate = 0; // Dynamic partner portal

export default async function PartnerPortalPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requireRole([
    "local_partner",
    "admin",
    "coordinator",
    "case_manager",
  ]);
  const view = (await searchParams)?.view;
  if (actor.role === "local_partner" && view !== "assignments") {
    const business = await supabaseAdmin
      .from("partner_businesses")
      .select("id")
      .eq("owner_id", actor.id)
      .maybeSingle();
    if (business.error)
      throw Error("Your partner workspace could not be loaded.");
    if (business.data) redirect("/partner/services");
  }
  // Transport fields only; never join cases or patient profiles.
  let taskQuery = supabaseAdmin
    .from("logistics_tasks")
    .select(
      "id,case_id,partner_id,task_type,patient_display_name,city,language_required,scheduled_at,flight_number,terminal,hotel,pickup_or_venue_details,payout_amount_usd,status,created_at",
    )
    .order("scheduled_at", { ascending: true });
  if (actor.role === "local_partner")
    taskQuery = taskQuery.eq("partner_id", actor.id);
  const { data: tasks, error: tasksError } = await taskQuery;
  if (tasksError)
    throw new Error("Could not load workspace information. Please try again.");

  const canManage = actor.role !== "local_partner";
  const [
    { data: partners, error: partnersError },
    { data: bookedCases, error: bookingsError },
  ] = canManage
    ? await Promise.all([
        supabaseAdmin
          .from("user_profiles")
          .select("id,full_name,is_active")
          .eq("role", "local_partner")
          .order("full_name"),
        supabaseAdmin
          .from("cases")
          .select("id,case_number")
          .in("stage", [
            "6_booking_confirmed",
            "7_travel_planning",
            "8_in_treatment",
            "9_post_treatment_followup",
          ])
          .order("created_at", { ascending: false }),
      ])
    : [
        { data: [], error: null },
        { data: [], error: null },
      ];
  if (partnersError || bookingsError)
    throw new Error("Could not load travel planning information.");
  return (
    <PortalShell
      role={
        actor.role === "coordinator" || actor.role === "case_manager"
          ? "coordinator"
          : "local_partner"
      }
      title="Transport assignments"
      subtitle={
        canManage
          ? "Plan travel tasks, confirm schedules and assign ground partners."
          : "Your scheduled pickups, transfers and interpreter appointments."
      }
    >
      <PartnerClient
        initialTasks={tasks || []}
        canManage={canManage}
        partners={partners || []}
        bookedCases={bookedCases || []}
        timezone={actor.timezone}
      />
    </PortalShell>
  );
}
