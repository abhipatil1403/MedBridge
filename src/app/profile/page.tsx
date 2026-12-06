import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { ProfileContent } from "./profile-content";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
export const dynamic = "force-dynamic";
export const metadata = { title: "Your account | MedBridge India" };
export default async function ProfilePage() {
  const actor = await getActor();
  if (!actor) redirect("/login?next=/profile");
  const role =
    actor.role === "family_co_decider"
      ? "patient"
      : actor.role === "case_manager"
        ? "coordinator"
        : actor.role;
  return (
    <PortalShell
      role={role as PortalRole}
      title="Account & preferences"
      hideHeading
    >
      <ProfileContent />
    </PortalShell>
  );
}
