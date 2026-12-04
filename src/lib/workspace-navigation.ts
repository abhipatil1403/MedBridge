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
