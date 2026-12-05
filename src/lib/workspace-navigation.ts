export const WORKSPACE_ROOTS = [
  "patient",
  "ops",
  "provider",
  "compliance",
  "partner",
  "admin",
] as const;
export type WorkspaceRoot = (typeof WORKSPACE_ROOTS)[number];

export const TOOL_NAMES: Record<string, string> = {
  appointments: "Appointments",
  hospitals: "Hospitals",
  doctors: "Specialists",
  treatments: "Treatments",
  "cost-comparison": "Cost planner",
  compare: "Compare options",
  "book-flights": "Flights & stays",
  "medical-visa": "Visa guide",
  "travel-concierge": "Travel support",
  "second-opinion": "Second opinion",
  visa: "Visa checklist",
  profile: "Account",
};

/** Keep shared screens and their detail links within the current workspace. */
export function workspaceHref(pathname: string, href: string): string {
  const root = pathname.split("/")[1] as WorkspaceRoot;
  if (
    !WORKSPACE_ROOTS.includes(root) ||
    !href.startsWith("/") ||
    href.startsWith("//")
  )
    return href;
  const url = new URL(href, "https://medbridge.invalid");
  if (root === "admin") {
    const routes = [
      ["/ops/cases", "/admin/operations"],
      ["/ops/copilot", "/admin/intake"],
      ["/compliance", "/admin/reviews"],
      ["/partner", "/admin/transport"],
    ];
    for (const [from, to] of routes) {
      if (url.pathname === from || url.pathname.startsWith(from + "/"))
        return to + url.pathname.slice(from.length) + url.search + url.hash;
    }
  }
  if (/^\/(hospital|doctor)\//.test(url.pathname))
    url.pathname = url.pathname.replace(/^\/(hospital|doctor)\//, "/$1s/");
  if (
    url.pathname === "/consultations" ||
    /^\/consultations\/[^/]+$/.test(url.pathname)
  )
    return `/${root}/tools/appointments${url.pathname.slice("/consultations".length)}${url.search}${url.hash}`;
  if (url.pathname === "/portal/visa")
    return `/${root}/tools/visa${url.search}${url.hash}`;
  if (Object.hasOwn(TOOL_NAMES, url.pathname.split("/")[1]))
    return `/${root}/tools${url.pathname}${url.search}${url.hash}`;
  return href;
}

export function navIsActive(pathname: string, search: string, href: string) {
  const target = new URL(href, "https://medbridge.invalid");
  if (target.search)
    return (
      pathname === target.pathname &&
      new URLSearchParams(search).get("tab") === target.searchParams.get("tab")
    );
  return (
    pathname === target.pathname || pathname.startsWith(target.pathname + "/")
  );
}

/** A loaded workspace already contains every tab's data. Other filters still navigate. */
export function localTabDestination(current: string, destination: string) {
  const from = new URL(current, "https://medbridge.invalid");
  const to = new URL(destination, from);
  if (
    from.origin !== to.origin ||
    from.pathname !== to.pathname ||
    !to.searchParams.has("tab")
  )
    return null;
  if (!WORKSPACE_ROOTS.includes(from.pathname.split("/")[1] as WorkspaceRoot))
    return null;
  const a = new URLSearchParams(from.search),
    b = new URLSearchParams(to.search);
  a.delete("tab");
  b.delete("tab");
  a.sort();
  b.sort();
  if (a.toString() !== b.toString() || from.hash !== to.hash) return null;
  return to.pathname + to.search + to.hash;
}
