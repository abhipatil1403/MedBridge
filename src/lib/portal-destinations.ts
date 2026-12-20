import { workspaceAccountHref } from "./workspace-navigation";
export type PortalRole =
  | "doctor"
  | "patient"
  | "coordinator"
  | "compliance_reviewer"
  | "provider_owner"
  | "local_partner"
  | "admin";
type NavItem = { label: string; href: string };
export const NAV: Record<
  PortalRole,
  { title: string; home: string; items: NavItem[] }
> = {
  doctor: {
    title: "Specialist",
    home: "/provider",
    items: [{ label: "Appointments", href: "/provider" }],
  },
  patient: {
    title: "Patient",
    home: "/patient/cases",
    items: [
      { label: "My cases", href: "/patient/cases" },
      { label: "My report vault", href: "/profile/reports" },
      {
        label: "Appointments",
        href: "/patient/tools/appointments"
      },
      { label: "Visa & travel", href: "/patient/tools/visa" },
      {
        label: "Cost planner",
        href: "/patient/tools/cost-comparison"
      },
      {
        label: "Compare options",
        href: "/patient/tools/compare"
      },
      {
        label: "Flights & stays",
        href: "/patient/tools/book-flights"
      },
      { label: "Hospitals", href: "/patient/tools/hospitals" },
      { label: "Specialists", href: "/patient/tools/doctors" },
    ],
  },
  coordinator: {
    title: "Operations",
    home: "/ops/cases",
    items: [
      { label: "Cases", href: "/ops/cases" },
      {
        label: "Appointments",
        href: "/ops/tools/appointments"
      },
      { label: "Call intake", href: "/ops/copilot" },
      { label: "Transport", href: "/ops/transport" },
      { label: "Hospitals", href: "/ops/tools/hospitals" },
      { label: "Specialists", href: "/ops/tools/doctors" },
      { label: "Treatments", href: "/ops/tools/treatments" },
    ],
  },
  provider_owner: {
    title: "Hospital",
    home: "/provider",
    items: [
      { label: "Quote requests", href: "/provider?tab=rfps" },
      {
        label: "Appointments",
        href: "/provider?tab=consultations"
      },
      { label: "Specialists", href: "/provider?tab=doctors" },
      { label: "Visa letters", href: "/provider?tab=visa" },
      {
        label: "Hospital details",
        href: "/provider?tab=facilities"
      },
      {
        label: "Treatment directory",
        href: "/provider/tools/treatments"
      },
    ],
  },
  compliance_reviewer: {
    title: "Reviews",
    home: "/compliance",
    items: [
      {
        label: "Account requests",
        href: "/compliance?tab=privacy"
      },
      {
        label: "Profile reviews",
        href: "/compliance?tab=superlatives"
      },
      {
        label: "Outcome claims",
        href: "/compliance?tab=outcomes"
      },
      {
        label: "Duplicate profiles",
        href: "/compliance?tab=dedupe"
      },
      {
        label: "Hospital directory",
        href: "/compliance/tools/hospitals"
      },
    ],
  },
  local_partner: {
    title: "Partner",
    home: "/partner",
    items: [
      {
        label: "My assignments",
        href: "/partner?view=assignments"
      },
      {
        label: "My business & services",
        href: "/partner/services"
      },
      {
        label: "Hospital locations",
        href: "/partner/tools/hospitals"
      },
    ],
  },
  admin: {
    title: "Administration",
    home: "/admin",
    items: [
      { label: "Overview & settings", href: "/admin" },
      { label: "Partner listings", href: "/admin/partners" },
      {
        label: "Agent operations",
        href: "/admin/agents"
      },
      {
        label: "External integrations",
        href: "/admin/integrations"
      },
      { label: "Cases", href: "/admin/operations" },
      {
        label: "Appointments",
        href: "/admin/tools/appointments"
      },
      { label: "Call intake", href: "/admin/intake" },
      { label: "Profile reviews", href: "/admin/reviews" },
      { label: "Transport", href: "/admin/transport" },
      {
        label: "Hospitals & providers",
        href: "/admin/providers"
      },
      { label: "Accounts", href: "/admin/accounts" },
      {
        label: "Hospital catalogue",
        href: "/admin/catalogue/hospitals"
      },
      { label: "Specialists", href: "/admin/catalogue/doctors" },
      {
        label: "Treatments & prices",
        href: "/admin/catalogue/treatments"
      },
      {
        label: "Partner applications",
        href: "/admin?tab=partners"
      },
    ],
  },
};
export function sharedDestinations(role: PortalRole, pathname: string): NavItem[] {
  return [
        {label:"Care operations",href:"/workspace/care-services"},
        ...(role!=="compliance_reviewer"?[{label:"Task inbox",href:"/workspace/inbox"}]:[]),
        ...(["patient","admin","doctor","local_partner"].includes(role)
          ? [{label:"Service desk",href:"/workspace/desk"}] : []),
        ...(["patient","admin","provider_owner","coordinator"].includes(role)
          ? [{label:"Care journey",href:"/workspace/journey"}] : []),
        {label:"Care plan & next steps",href:"/workspace/care"},
        {
          label: "Support & resolutions",
          href: "/workspace/support"
        },
        {
          label: "Payments & obligations",
          href: "/workspace/finance"
        },
        ...(role === "patient"
          ? [
              {
                label: "Patient intake",
                href: "/workspace/intake"
              },
              {
                label: "Family access",
                href: "/workspace/caregivers"
              },
              {
                label: "Sharing history",
                href: "/workspace/sharing"
              },
              {
                label: "Privacy requests",
                href: "/workspace/privacy"
              },
            ]
          : []),
        ...(["doctor", "provider_owner", "admin"].includes(role)
          ? [
              {
                label: "Availability",
                href: "/workspace/availability"
              },
              {
                label: "Credentials",
                href: "/workspace/credentials"
              },
            ]
          : []),
        ...(["admin", "coordinator"].includes(role)
          ? [
              {
                label: "Exceptions & performance",
                href: "/workspace/operations"
              },
            ]
          : []),
        ...(["admin", "provider_owner"].includes(role)
          ? [
              {
                label: "Team permissions",
                href: "/workspace/team"
              },
            ]
          : []),
        ...(["local_partner","patient"].includes(role)
          ? [
              {
                label: "Service bookings",
                href: "/workspace/services"
              },
            ]
          : []),
        {
          label: "Account security",
          href: workspaceAccountHref(pathname, role, true)
        },
        ];
}
