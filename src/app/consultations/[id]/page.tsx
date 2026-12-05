import { redirect, notFound } from "next/navigation";
import { consultationActor, readConsultation } from "@/lib/consultations";
import { ConsultationDesk } from "@/components/consultation-desk";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
export const dynamic = "force-dynamic";
export default async function AppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let actor;
  try {
    actor = await consultationActor();
  } catch {
    redirect("/login?next=" + encodeURIComponent("/consultations/" + id));
  }
  let appointment;
  try {
    appointment = await readConsultation(actor, id);
  } catch {
    notFound();
  }
  const role =
    actor.role === "doctor"
      ? "doctor"
      : actor.role === "case_manager"
        ? "coordinator"
        : actor.role;
  return (
    <PortalShell role={role as PortalRole} title="Appointment details">
      <ConsultationDesk
        actor={actor}
        initialAppointments={[appointment]}
        detail
      />
    </PortalShell>
  );
}
