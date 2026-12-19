import { ConsultationDesk } from "./consultation-desk";
import {
  consultationActor,
  consultationList,
  readConsultation,
} from "@/lib/consultations";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/workflow";
import { PortalShell, type PortalRole } from "./portal-shell";
import { TOOL_NAMES, type WorkspaceRoot } from "@/lib/workspace-navigation";
import HospitalsPage from "@/app/hospitals/page";
import HospitalPage from "@/app/hospitals/[slug]/page";
import DoctorsPage from "@/app/doctors/page";
import DoctorPage from "@/app/doctors/[slug]/page";
import TreatmentsPage from "@/app/treatments/page";
import TreatmentPage from "@/app/treatments/[slug]/page";
import CostsPage from "@/app/cost-comparison/page";
import ComparePage from "@/app/compare/page";
import FlightsPage from "@/app/book-flights/page";
import VisaPage from "@/app/medical-visa/page";
import TravelPage from "@/app/travel-concierge/page";
import OpinionPage from "@/app/second-opinion/page";
import { ProfileContent } from "@/app/profile/profile-content";
import { AccountSecurity } from "./account-security";
import { VisaChecklist } from "./visa-checklist";

const CONFIG: Record<WorkspaceRoot, { role: PortalRole; roles: string[] }> = {
  patient: {
    role: "patient",
    roles: ["patient", "family_co_decider", "admin"],
  },
  ops: { role: "coordinator", roles: ["coordinator", "case_manager", "admin"] },
  provider: {
    role: "provider_owner",
    roles: ["provider_owner", "doctor", "admin"],
  },
  compliance: {
    role: "compliance_reviewer",
    roles: ["compliance_reviewer", "admin"],
  },
  partner: { role: "local_partner", roles: ["local_partner", "admin"] },
  admin: { role: "admin", roles: ["admin"] },
};

export async function WorkspaceToolPage({
  root,
  section,
  searchParams,
}: {
  root: WorkspaceRoot;
  section: string[];
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspaceActor = await requireRole(CONFIG[root].roles);
  const [tool, slug, extra] = section;
  if (!TOOL_NAMES[tool] || extra) notFound();
  const props = { searchParams };
  let content;
  if (tool === "appointments") {
    const actor = await consultationActor();
    content = (
      <ConsultationDesk
        actor={actor}
        initialAppointments={
          slug
            ? [await readConsultation(actor, slug)]
            : await consultationList(actor)
        }
        detail={!!slug}
      />
    );
  } else if (tool === "hospitals")
    content = slug ? (
      <HospitalPage params={Promise.resolve({ slug })} />
    ) : (
      <HospitalsPage {...props} />
    );
  else if (tool === "doctors")
    content = slug ? (
      <DoctorPage params={Promise.resolve({ slug })} />
    ) : (
      <DoctorsPage {...props} />
    );
  else if (tool === "treatments")
    content = slug ? (
      <TreatmentPage params={Promise.resolve({ slug })} />
    ) : (
      <TreatmentsPage />
    );
  else {
    if (slug) notFound();
    if (tool === "cost-comparison") content = <CostsPage {...props} />;
    else if (tool === "compare") content = <ComparePage />;
    else if (tool === "book-flights") content = <FlightsPage {...props} />;
    else if (tool === "medical-visa") content = <VisaPage />;
    else if (tool === "travel-concierge") content = <TravelPage />;
    else if (tool === "second-opinion") content = <OpinionPage />;
    else if (tool === "profile") content = <ProfileContent />;
    else if (tool === "security") content = <AccountSecurity />;
    else content = <VisaChecklist />;
  }
  return (
    <PortalShell
      role={workspaceActor.role === "doctor" ? "doctor" : CONFIG[root].role}
      title={
        tool === "appointments" && slug
          ? "Appointment details"
          : TOOL_NAMES[tool]
      }
      hideHeading={!["visa", "appointments"].includes(tool)}
    >
      <div className="workspace-tool" data-tool={tool} data-detail={!!slug}>
        {content}
      </div>
    </PortalShell>
  );
}
