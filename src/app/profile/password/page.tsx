import { redirect } from "next/navigation";
import { consultationActor } from "@/lib/consultations";
import { PortalShell } from "@/components/portal-shell";
import { StaffPasswordForm } from "@/components/staff-password-form";
export default async function PasswordPage() {
  const a = await consultationActor();
  if (a.role !== "doctor") redirect("/profile");
  return (
    <PortalShell role="doctor" title="Set your specialist password">
      <StaffPasswordForm />
    </PortalShell>
  );
}
