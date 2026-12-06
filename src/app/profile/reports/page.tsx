import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { PortalShell } from "@/components/portal-shell";
import { ReportVault } from "@/components/report-vault";
export default async function Page() {
  const actor = await getActor();
  if (!actor?.is_active) redirect("/login?next=/profile/reports");
  if (actor.role !== "patient") redirect("/profile");
  return (
    <PortalShell role="patient" title="My report vault">
      <ReportVault />
    </PortalShell>
  );
}
