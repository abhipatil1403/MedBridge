import { redirect } from "next/navigation";
import { consultationActor, consultationList, db } from "@/lib/consultations";
import { ConsultationDesk } from "@/components/consultation-desk";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
export const dynamic = "force-dynamic";
export default async function ConsultationsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  let actor;
  try {
    actor = await consultationActor();
  } catch {
    redirect("/login?next=/consultations");
  }
  const q = await searchParams;
  const bookingDoctor =
    actor.role === "patient" && typeof q?.doctor === "string"
      ? (
          await db
            .from("doctors")
            .select("*")
            .eq("id", q.doctor)
            .eq("is_active", true)
            .is("deleted_at", null)
            .neq("compliance", "BLOCKED")
            .neq("verification", "Disputed")
            .maybeSingle()
        ).data
      : null;
  const role =
    actor.role === "doctor"
      ? "doctor"
      : actor.role === "case_manager"
        ? "coordinator"
        : actor.role;
  return (
    <PortalShell
      role={role as PortalRole}
      title="Appointments"
      subtitle="Your consultation requests, schedule, payments and private meeting rooms."
    >
      <ConsultationDesk
        actor={actor}
        initialAppointments={await consultationList(actor)}
        bookingDoctor={bookingDoctor}
        bookingType={
          q?.type === "written_opinion" ? "written_opinion" : "video"
        }
      />
    </PortalShell>
  );
}
