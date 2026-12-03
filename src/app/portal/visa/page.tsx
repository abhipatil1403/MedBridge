"use client";
import { PortalShell } from "@/components/portal-shell";
import { VisaChecklist } from "@/components/visa-checklist";
export default function Page() {
  return (
    <PortalShell role="patient" title="Visa & travel">
      <VisaChecklist />
    </PortalShell>
  );
}
