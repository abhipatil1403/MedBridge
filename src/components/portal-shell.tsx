"use client";
import { FeedbackMessage } from "@/components/feedback";
import { TranslatedText } from "@/components/translated-text";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import Link from "@/components/workspace-link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X, LogOut, UserCircle, ChevronLeft, PanelLeftClose, PanelLeftOpen } from "@/components/ui-icons";
import { workspaceNavIcon } from "./workspace-nav-icons";
import { LanguageSelector } from "@/components/language-selector";
import { CurrencySelector } from "./currency-selector";
import { NotificationBell } from "./notification-bell";
import {
  navIsActive,
  workspaceParent,
  workspaceAccountHref,
} from "@/lib/workspace-navigation";
import { BrandLink } from "./brand-link";
import { clientResource, clearClientResources } from "@/lib/client-resource";
import {
  PortalHeadingContext,
  usePageHeading,
} from "@/components/page-heading";
export type PortalRole =
  | "doctor"
  | "patient"
  | "coordinator"
  | "compliance_reviewer"
  | "provider_owner"
  | "local_partner"
  | "admin";
type NavItem = { label: string; href: string; icon: React.ElementType };
const sidebarPositions = new Map<string, number>();
const sidebarCollapsed = new Map<string, boolean>();
const NAV: Record<
  PortalRole,
  { title: string; home: string; items: NavItem[] }
> = {
  doctor: {
    title: "Specialist",
    home: "/provider",
    items: [{ label: "Appointments", href: "/provider", icon: workspaceNavIcon("Appointments") }],
  },
  patient: {
    title: "Patient",
    home: "/patient/cases",
    items: [
      { label: "My cases", href: "/patient/cases", icon: workspaceNavIcon("My cases") },
      { label: "My report vault", href: "/profile/reports", icon: workspaceNavIcon("My report vault") },
      {
        label: "Appointments",
        href: "/patient/tools/appointments",
        icon: workspaceNavIcon("Appointments"),
      },
      { label: "Visa & travel", href: "/patient/tools/visa", icon: workspaceNavIcon("Visa & travel") },
      {
        label: "Cost planner",
        href: "/patient/tools/cost-comparison",
        icon: workspaceNavIcon("Cost planner"),
      },
      {
        label: "Compare options",
        href: "/patient/tools/compare",
        icon: workspaceNavIcon("Compare options"),
      },
      {
        label: "Flights & stays",
        href: "/patient/tools/book-flights",
        icon: workspaceNavIcon("Flights & stays"),
      },
      { label: "Hospitals", href: "/patient/tools/hospitals", icon: workspaceNavIcon("Hospitals") },
      { label: "Specialists", href: "/patient/tools/doctors", icon: workspaceNavIcon("Specialists") },
    ],
  },
  coordinator: {
    title: "Operations",
    home: "/ops/cases",
    items: [
      { label: "Cases", href: "/ops/cases", icon: workspaceNavIcon("Cases") },
      {
        label: "Appointments",
        href: "/ops/tools/appointments",
        icon: workspaceNavIcon("Appointments"),
      },
      { label: "Call intake", href: "/ops/copilot", icon: workspaceNavIcon("Call intake") },
      { label: "Transport", href: "/ops/transport", icon: workspaceNavIcon("Transport") },
      { label: "Hospitals", href: "/ops/tools/hospitals", icon: workspaceNavIcon("Hospitals") },
      { label: "Specialists", href: "/ops/tools/doctors", icon: workspaceNavIcon("Specialists") },
      { label: "Treatments", href: "/ops/tools/treatments", icon: workspaceNavIcon("Treatments") },
    ],
  },
  provider_owner: {
    title: "Hospital",
    home: "/provider",
    items: [
      { label: "Quote requests", href: "/provider?tab=rfps", icon: workspaceNavIcon("Quote requests") },
      {
        label: "Appointments",
        href: "/provider?tab=consultations",
        icon: workspaceNavIcon("Appointments"),
      },
      { label: "Specialists", href: "/provider?tab=doctors", icon: workspaceNavIcon("Specialists") },
      { label: "Visa letters", href: "/provider?tab=visa", icon: workspaceNavIcon("Visa letters") },
      {
        label: "Hospital details",
        href: "/provider?tab=facilities",
        icon: workspaceNavIcon("Hospital details"),
      },
      {
        label: "Treatment directory",
        href: "/provider/tools/treatments",
        icon: workspaceNavIcon("Treatment directory"),
      },
    ],
  },
  compliance_reviewer: {
    title: "Reviews",
    home: "/compliance",
    items: [
      {
        label: "Account requests",
        href: "/compliance?tab=privacy",
        icon: workspaceNavIcon("Account requests"),
      },
      {
        label: "Profile reviews",
        href: "/compliance?tab=superlatives",
        icon: workspaceNavIcon("Profile reviews"),
      },
      {
        label: "Outcome claims",
        href: "/compliance?tab=outcomes",
        icon: workspaceNavIcon("Outcome claims"),
      },
      {
        label: "Duplicate profiles",
        href: "/compliance?tab=dedupe",
        icon: workspaceNavIcon("Duplicate profiles"),
      },
      {
        label: "Hospital directory",
        href: "/compliance/tools/hospitals",
        icon: workspaceNavIcon("Hospital directory"),
      },
    ],
  },
  local_partner: {
    title: "Transport",
    home: "/partner",
    items: [
      {
        label: "My assignments",
        href: "/partner?view=assignments",
        icon: workspaceNavIcon("My assignments"),
      },
      {
        label: "My business & services",
        href: "/partner/services",
        icon: workspaceNavIcon("My business & services"),
      },
      {
        label: "Hospital locations",
        href: "/partner/tools/hospitals",
        icon: workspaceNavIcon("Hospital locations"),
      },
    ],
  },
  admin: {
    title: "Administration",
    home: "/admin",
    items: [
      { label: "Overview & settings", href: "/admin", icon: workspaceNavIcon("Overview & settings") },
      { label: "Partner listings", href: "/admin/partners", icon: workspaceNavIcon("Partner listings") },
      {
        label: "Agent operations",
        href: "/admin/agents",
        icon: workspaceNavIcon("Agent operations"),
      },
      { label: "Cases", href: "/admin/operations", icon: workspaceNavIcon("Cases") },
      {
        label: "Appointments",
        href: "/admin/tools/appointments",
        icon: workspaceNavIcon("Appointments"),
      },
      { label: "Call intake", href: "/admin/intake", icon: workspaceNavIcon("Call intake") },
      { label: "Profile reviews", href: "/admin/reviews", icon: workspaceNavIcon("Profile reviews") },
      { label: "Transport", href: "/admin/transport", icon: workspaceNavIcon("Transport") },
      {
        label: "Hospitals & providers",
        href: "/admin/providers",
        icon: workspaceNavIcon("Hospitals & providers"),
      },
      { label: "Accounts", href: "/admin/accounts", icon: workspaceNavIcon("Accounts") },
      {
        label: "Hospital catalogue",
        href: "/admin/catalogue/hospitals",
        icon: workspaceNavIcon("Hospital catalogue"),
      },
      { label: "Specialists", href: "/admin/catalogue/doctors", icon: workspaceNavIcon("Specialists") },
      {
        label: "Treatments & prices",
        href: "/admin/catalogue/treatments",
        icon: workspaceNavIcon("Treatments & prices"),
      },
      {
        label: "Partner applications",
        href: "/admin?tab=partners",
        icon: workspaceNavIcon("Partner applications"),
      },
    ],
  },
};
export function PortalShell({
  role: requestedRole,
  title,
  subtitle,
  caseNumber,
  stage,
  actions,
  children,
  cases = [],
  hideHeading = false,
}: {
  hideHeading?: boolean;
  role: PortalRole;
  title: string;
  subtitle?: string;
  caseNumber?: string;
  stage?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  cases?: {
    id: string;
    case_number: string;
    target_specialty?: string | null;
  }[];
}) {
  const pathname = usePathname();
  const { title: contentTitle } = usePageHeading();
  const search = useSearchParams();
  const role = pathname.startsWith("/admin") ? "admin" : requestedRole;
  const parent = workspaceParent(pathname, role);
  const [doctorMode, setDoctorMode] = useState(false);
  const config = doctorMode
    ? {
        title: "Specialist",
        home: "/provider",
        items: [{ label: "Appointments", href: "/provider", icon: workspaceNavIcon("Appointments") }],
      }
    : NAV[role];
  const currentTab =
    search.get("tab") ||
    (role === "provider_owner"
      ? "rfps"
      : role === "compliance_reviewer"
        ? "superlatives"
        : "");
  const selectedPage = [...config.items]
    .sort((a, b) => Number(b.href.includes("?")) - Number(a.href.includes("?")))
    .find((item) =>
      navIsActive(
        pathname,
        search.toString() || "tab=" + currentTab,
        item.href,
      ),
    );
  const pageTitle =
    pathname === "/provider"
      ? doctorMode || role === "doctor"
        ? "Appointments"
        : selectedPage?.label || "Quote requests"
      : pathname === config.home
        ? selectedPage?.label || title
        : hideHeading && /\/tools\/[^/]+\/[^/]+$/.test(pathname) && contentTitle
          ? contentTitle
          : title;
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    setCollapsed(sidebarCollapsed.get(role) || false);
    if (sidebarRef.current)
      sidebarRef.current.scrollTop = sidebarPositions.get(role) || 0;
  }, [role, pathname]);
  const [mobile, setMobile] = useState(false);
  const [account, setAccount] = useState(false);
  const [profile, setProfile] = useState<{
    full_name?: string;
    email?: string;
  } | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    clientResource("/api/auth/current-user")
      .then((d) => {
        if (active) {
          setProfile(d.profile || null);
          setDoctorMode(d.profile?.role === "doctor");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    setMobile(false);
    setAccount(false);
  }, [pathname, search]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobile(false);
        setAccount(false);
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  async function logout() {
    setSigningOut(true);
    setError("");
    try {
      const r = await fetch("/api/auth/logout", {
        method: "POST",
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw Error("Unable to sign out. Please try again.");
      clearClientResources();
      sidebarPositions.clear();
      sidebarCollapsed.clear();
      window.location.replace("/login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign out.");
      setSigningOut(false);
    }
  }
  const nav = (compact = false) => (
    <nav aria-label="Workspace navigation" className="workspace-nav">
      {[
        ...config.items,
        {
          label: "Care plan & next steps",
          href: "/workspace/care",
          icon: workspaceNavIcon("Care plan & next steps"),
        },
        {
          label: "Support & resolutions",
          href: "/workspace/support",
          icon: workspaceNavIcon("Support & resolutions"),
        },
        {
          label: "Payments & obligations",
          href: "/workspace/finance",
          icon: workspaceNavIcon("Payments & obligations"),
        },
        ...(role === "patient"
          ? [
              {
                label: "Patient intake",
                href: "/workspace/intake",
                icon: workspaceNavIcon("Patient intake"),
              },
              {
                label: "Family access",
                href: "/workspace/caregivers",
                icon: workspaceNavIcon("Family access"),
              },
              {
                label: "Sharing history",
                href: "/workspace/sharing",
                icon: workspaceNavIcon("Sharing history"),
              },
              {
                label: "Privacy requests",
                href: "/workspace/privacy",
                icon: workspaceNavIcon("Privacy requests"),
              },
            ]
          : []),
        ...(["doctor", "provider_owner", "admin"].includes(role)
          ? [
              {
                label: "Availability",
                href: "/workspace/availability",
                icon: workspaceNavIcon("Availability"),
              },
              {
                label: "Credentials",
                href: "/workspace/credentials",
                icon: workspaceNavIcon("Credentials"),
              },
            ]
          : []),
        ...(["admin", "coordinator"].includes(role)
          ? [
              {
                label: "Exceptions & performance",
                href: "/workspace/operations",
                icon: workspaceNavIcon("Exceptions & performance"),
              },
            ]
          : []),
        ...(["admin", "provider_owner"].includes(role)
          ? [
              {
                label: "Team permissions",
                href: "/workspace/team",
                icon: workspaceNavIcon("Team permissions"),
              },
            ]
          : []),
        ...(role === "local_partner"
          ? [
              {
                label: "Service bookings",
                href: "/workspace/services",
                icon: workspaceNavIcon("Service bookings"),
              },
            ]
          : []),
        {
          label: "Account security",
          href: workspaceAccountHref(pathname, role, true),
          icon: workspaceNavIcon("Account security"),
        },
      ].map((item) => {
        const active =
          navIsActive(
            pathname,
            search.toString() ||
              "tab=" +
                (role === "provider_owner"
                  ? "rfps"
                  : role === "compliance_reviewer"
                    ? "superlatives"
                    : ""),
            item.href,
          ) && !(item.href === "/admin" && pathname !== "/admin");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            title={item.label}
            className={active ? "active" : ""}
          >
            <item.icon size={18} />
            {!compact && (
              <span>
                <TranslatedText text={item.label || ""} />{" "}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <div className="portal-workspace" data-role={role}>
      <header className="workspace-topbar">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="workspace-icon workspace-mobile-toggle"
            aria-label="Open workspace navigation"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X size={20} /> : <Menu size={20} />}
          </button>
          <BrandLink />
          <span className="hidden sm:block h-5 border-l border-slate-200" />
          <h1 className="workspace-header-title" title={pageTitle}>
            <TranslatedText text={pageTitle || ""} />
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSelector />
          <CurrencySelector />
          <NotificationBell />
          <div className="relative">
            <button
              className="workspace-avatar"
              aria-label="Account menu"
              aria-expanded={account}
              onClick={() => setAccount(!account)}
            >
              {(profile?.full_name || config.title)
                .split(" ")
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </button>
            {account && (
              <>
                <button
                  className="fixed inset-0 z-40 cursor-default"
                  aria-label="Close account menu"
                  onClick={() => setAccount(false)}
                />
                <div className="workspace-account">
                  <p className="font-medium">
                    {profile?.full_name || "Your account"}
                  </p>
                  <p className="break-all text-sm text-slate-500 mb-3">
                    {profile?.email}
                  </p>
                  <Link href={workspaceAccountHref(pathname, role)}>
                    <UserCircle size={18} />{" "}
                    <TranslatedText text={"Account & preferences"} />
                  </Link>
                  <button onClick={logout} disabled={signingOut}>
                    <LogOut size={18} />
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      {error && (
        <FeedbackMessage
          role="alert"
          className="p-4 text-rose-700 bg-rose-50"
          inline
        >
          {error}
        </FeedbackMessage>
      )}
      <div
        className={`workspace-frame ${collapsed ? "workspace-collapsed" : ""}`}
      >
        <aside
          ref={sidebarRef}
          className="workspace-sidebar"
          onScroll={(e) =>
            sidebarPositions.set(role, e.currentTarget.scrollTop)
          }
        >
          <div className="flex items-center justify-between mb-5 px-3">
            {!collapsed && (
              <span className="text-xs uppercase tracking-[.12em] text-slate-500">
                <TranslatedText text={"Your workspace"} />
              </span>
            )}
            <button
              className="workspace-icon"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                sidebarCollapsed.set(role, !collapsed);
                setCollapsed(!collapsed);
              }}
            >
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>
          </div>
          {nav(collapsed)}
          {!collapsed && cases.length > 0 && (
            <section className="workspace-case-list">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-medium">
                  <TranslatedText text={"Your cases"} />
                </h2>
                <Link href={config.home} className="text-xs text-[#0B5C4C]">
                  <TranslatedText text={"View all"} />
                </Link>
              </div>
              {cases.map((c) => (
                <Link
                  key={c.id}
                  href={`${requestedRole === "patient" ? "/patient/cases" : "/ops/cases"}/${c.id}`}
                  aria-current={pathname.endsWith(c.id) ? "page" : undefined}
                >
                  <span className="block text-sm font-medium">
                    {c.target_specialty || c.case_number}
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">
                    {c.case_number}
                  </span>
                </Link>
              ))}
            </section>
          )}
          {!collapsed && (
            <div className="workspace-sidebar-bottom">
              <Link href={workspaceAccountHref(pathname, role)}>
                <UserCircle size={18} />{" "}
                <TranslatedText text={"Account & preferences"} />
              </Link>
            </div>
          )}
        </aside>
        {mobile && (
          <div className="workspace-mobile-overlay fixed inset-0 top-16 z-40 flex lg:hidden">
            <div className="workspace-mobile-panel w-[min(320px,85vw)] border-r p-4 overflow-y-auto">
              {nav()}
              {cases.length > 0 && (
                <div className="mt-5 border-t pt-4">
                  <p className="text-sm text-slate-500 mb-3">
                    <TranslatedText text={"Your cases"} />
                  </p>
                  {cases.map((c) => (
                    <Link
                      key={c.id}
                      className="block py-3 text-sm"
                      href={`${requestedRole === "patient" ? "/patient/cases" : "/ops/cases"}/${c.id}`}
                    >
                      {c.case_number} · {c.target_specialty}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <button
              className="flex-1 bg-slate-950/20"
              aria-label="Close navigation"
              onClick={() => setMobile(false)}
            />
          </div>
        )}
        <main className="workspace-main">
          {parent && (
            <Link href={parent.href} className="workspace-return">
              <ChevronLeft size={16} />
              <TranslatedText text={parent.label} />
            </Link>
          )}
          {!hideHeading && (caseNumber || (subtitle && role !== "admin") || stage || actions) && (
            <div className="workspace-page-context">
              {caseNumber && !parent && (
                <Link href={config.home} className="workspace-back">
                  <ChevronLeft size={16} />{" "}
                  <TranslatedText text={"All cases"} />
                </Link>
              )}
              <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
                <div className="min-w-0">
                  {caseNumber && (
                    <p className="workspace-case-reference">{caseNumber}</p>
                  )}
                  {subtitle && role !== "admin" && (
                    <p className="workspace-subtitle">
                      <TranslatedText text={subtitle || ""} />{" "}
                    </p>
                  )}
                  {stage && (
                    <p className="mt-3 text-sm text-[#0B5C4C]">
                      {stage.replace(/^Stage:\s*\d+\s*/, "")}
                    </p>
                  )}
                </div>
                {actions && (
                  <div className="workspace-heading-actions">{actions}</div>
                )}
              </div>
            </div>
          )}
          <PortalHeadingContext.Provider value={true}>
            <div className="workspace-content">{children}</div>
          </PortalHeadingContext.Provider>
        </main>
      </div>
    </div>
  );
}
