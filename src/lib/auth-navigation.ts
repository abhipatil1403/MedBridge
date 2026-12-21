export const ROLE_HOMES: Record<string, string> = {
  patient: "/patient/cases",
  family_co_decider: "/patient/cases",
  coordinator: "/ops/cases",
  case_manager: "/ops/cases",
  provider_owner: "/provider",
  doctor: "/provider",
  compliance_reviewer: "/compliance",
  driver: "/driver",
  local_partner: "/partner",
  admin: "/admin",
};

const WORKSPACE_ROLES: Record<string, string[]> = {
  patient: ["patient", "family_co_decider", "admin"],
  ops: ["coordinator", "case_manager", "admin"],
  provider: ["provider_owner", "doctor", "admin"],
  compliance: ["compliance_reviewer", "admin"],
  driver: ["driver"],
  partner: ["local_partner", "admin"],
  admin: ["admin"],
};

/** Navigation must not offer links that middleware will immediately reject. */
export function canOpenWorkspace(role: string, href: string) {
  const segment = new URL(href, "https://medbridge.invalid").pathname.split(
    "/",
  )[1];
  if (role === "driver") return segment === "driver";
  if (segment === "profile") return Object.hasOwn(ROLE_HOMES, role);
  const roles = WORKSPACE_ROLES[segment];
  return !Array.isArray(roles) || roles.includes(role);
}

/** Only resume an application page that the database profile may open. */
export function loginDestination(role: string, requested?: unknown) {
  if (role === "driver") return "/driver";
  const home = ROLE_HOMES[role] || "/profile";
  if (
    typeof requested !== "string" ||
    !requested.startsWith("/") ||
    requested.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(requested)
  )
    return home;
  let url: URL;
  try {
    url = new URL(requested, "https://medbridge.invalid");
  } catch {
    return home;
  }
  if (url.origin !== "https://medbridge.invalid") return home;
  const segment = url.pathname.split("/")[1];
  if (
    ["ai", "consultations"].includes(segment) &&
    Object.hasOwn(ROLE_HOMES, role)
  )
    return requested;
  if (["profile", "workspace", "reset-password"].includes(segment))
    return requested;
  if (["partner-with-us", "agent-context"].includes(segment)) return requested;
  const allowedRoles = WORKSPACE_ROLES[segment];
  if (!Array.isArray(allowedRoles) || !allowedRoles.includes(role)) return home;
  return requested;
}
