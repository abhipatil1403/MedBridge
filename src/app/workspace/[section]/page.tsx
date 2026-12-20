import { redirect, notFound } from "next/navigation";
import { readinessActor } from "@/lib/readiness";
import { workSections, type WorkSection } from "@/lib/readiness-labels";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
import { ReadinessWorkspace } from "@/components/readiness-workspace";
import { FinancialPlanner } from "@/components/financial-planner";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(workSections, section)) notFound();
  let a;
  try {
    a = await readinessActor(section);
  } catch (e) {
    if ((e as any)?.status === 403) redirect("/profile");
    redirect("/login?next=" + encodeURIComponent("/workspace/" + section));
  }
  const role = (
    a.role === "case_manager"
      ? "coordinator"
      : a.role === "family_co_decider"
        ? "patient"
        : a.role
  ) as PortalRole;
  return (
    <PortalShell role={role} title={workSections[section as WorkSection]}>
      <ReadinessWorkspace
        key={section}
        section={section as WorkSection}
        actor={{
          id: a.id,
          role: a.role,
          timezone: a.timezone,
          full_name: a.full_name,
        }}
      />
      {section === "finance" && <FinancialPlanner />}
    </PortalShell>
  );
}
