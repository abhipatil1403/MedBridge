"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  PhoneCall,
  ShieldCheck,
  Building2,
  Truck,
  Settings,
  Users,
  Scale,
  Menu,
  X,
  ChevronRight,
  Plane,
  LogOut,
  UserCircle,
  ExternalLink,
  HeartHandshake,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { CurrencySelector } from "./currency-selector";
import { NotificationBell } from "./notification-bell";
import { canOpenWorkspace } from "@/lib/auth-navigation";

export type PortalRole =
  | "patient"
  | "coordinator"
  | "compliance_reviewer"
  | "provider_owner"
  | "local_partner"
  | "admin";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

const ROLE_NAV: Record<
  PortalRole,
  {
    title: string;
    color: string;
    badge: string;
    homeLink: string;
    items: NavItem[];
  }
> = {
  patient: {
    title: "Patient & Family Portal",
    color: "bg-[#0B5C4C]/10 text-[#0B5C4C] border-[#0B5C4C]/25",
    badge: "Patient / Family",
    homeLink: "/patient/cases",
    items: [
      {
        label: "My Care Cases",
        href: "/patient/cases",
        icon: FileText,
        badge: "Active",
      },
      {
        label: "Medical Visa & Trip",
        href: "/portal/visa",
        icon: Plane,
        badge: "e-Med",
      },
      { label: "Cost Comparison", href: "/cost-comparison", icon: Scale },
      { label: "Compare Hospitals", href: "/compare", icon: ShieldCheck },
      { label: "Book Flights & Stays", href: "/book-flights", icon: Plane },
      { label: "Hospital Directory", href: "/hospitals", icon: Building2 },
    ],
  },
  coordinator: {
    title: "Operations & Care Management",
    color: "bg-[#14826D]/10 text-[#0B5C4C] border-[#14826D]/25",
    badge: "Care Coordinator",
    homeLink: "/ops/cases",
    items: [
      {
        label: "Cases & Kanban",
        href: "/ops/cases",
        icon: FileText,
        badge: "Live",
      },
      {
        label: "AI Phone Copilot",
        href: "/ops/copilot",
        icon: PhoneCall,
        badge: "Groq",
      },
      { label: "Hospital Registry", href: "/hospitals", icon: Building2 },
      { label: "Specialist Directory", href: "/doctors", icon: Users },
      { label: "Surgical Packages", href: "/treatments", icon: Scale },
    ],
  },
  provider_owner: {
    title: "Provider & Hospital Desk",
    color: "bg-[#0B1F3A]/10 text-[#0B1F3A] border-[#0B1F3A]/20",
    badge: "Hospital Desk",
    homeLink: "/provider",
    items: [
      {
        label: "Provider Command Desk",
        href: "/provider",
        icon: Building2,
        badge: "IPD",
      },
      { label: "Operations Pipeline", href: "/ops/cases", icon: FileText },
      { label: "Hospital Catalog", href: "/hospitals", icon: Building2 },
      { label: "Surgical Packages", href: "/treatments", icon: Scale },
    ],
  },
  compliance_reviewer: {
    title: "Regulatory & Ethics Workbench",
    color: "bg-[#D99B26]/10 text-[#9A6B11] border-[#D99B26]/30",
    badge: "NMC Clause 6.1",
    homeLink: "/compliance",
    items: [
      {
        label: "Ethics & Redline Review",
        href: "/compliance",
        icon: ShieldCheck,
        badge: "6.1",
      },
      { label: "System Governance", href: "/admin", icon: Settings },
      { label: "Directory Audit", href: "/hospitals", icon: Building2 },
    ],
  },
  local_partner: {
    title: "Ground Logistics & Dispatch",
    color: "bg-slate-100 text-[#0B1F3A] border-slate-300",
    badge: "Ground Partner",
    homeLink: "/partner",
    items: [
      {
        label: "Assigned Dispatches",
        href: "/partner",
        icon: Truck,
        badge: "DPDP",
      },
      { label: "Hospital Hubs", href: "/hospitals", icon: Building2 },
    ],
  },
  admin: {
    title: "System Administration",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    badge: "System Admin",
    homeLink: "/admin",
    items: [
      {
        label: "Governance Console",
        href: "/admin",
        icon: Settings,
        badge: "Root",
      },
      { label: "Operations Pipeline", href: "/ops/cases", icon: FileText },
      { label: "Compliance Workbench", href: "/compliance", icon: ShieldCheck },
      { label: "Ground Logistics", href: "/partner", icon: Truck },
    ],
  },
};

const DEFAULT_PROFILES: Record<
  PortalRole,
  { name: string; email: string; initials: string }
> = {
  patient: { name: "Patient", email: "", initials: "P" },
  coordinator: { name: "Care team", email: "", initials: "CT" },
  provider_owner: { name: "Provider", email: "", initials: "PR" },
  compliance_reviewer: { name: "Compliance", email: "", initials: "CO" },
  local_partner: { name: "Ground partner", email: "", initials: "GP" },
  admin: { name: "Administrator", email: "", initials: "AD" },
};

export function PortalShell({
  role,
  title,
  subtitle,
  caseNumber,
  stage,
  actions,
  children,
}: {
  role: PortalRole;
  title: string;
  subtitle?: string;
  caseNumber?: string;
  stage?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<{
    full_name?: string | null;
    email?: string;
    role?: string;
  } | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState("");

  const profileRef = useRef<HTMLDivElement>(null);
  const roleConfig = ROLE_NAV[role] || ROLE_NAV.patient;
  const defaultProfile = DEFAULT_PROFILES[role] || DEFAULT_PROFILES.patient;

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/current-user");
        const data = await res.json();
        if (data?.isAuthenticated && data?.profile) {
          setUserProfile(data.profile);
        }
      } catch {
        // Fallback to role default
      }
    };
    fetchUser();

    const handleAuthChange = () => fetchUser();
    window.addEventListener("medbridge_auth_changed", handleAuthChange);
    return () =>
      window.removeEventListener("medbridge_auth_changed", handleAuthChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [profileDropdownOpen]);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setActionError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        throw new Error("Sign out could not be completed. Please try again.");
      window.location.replace("/login");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Sign out failed. Please try again.",
      );
      setSigningOut(false);
    }
  };
  const navItems = roleConfig.items.filter((item) =>
    canOpenWorkspace(userProfile?.role || role, item.href),
  );

  const displayName = userProfile?.full_name || defaultProfile.name;
  const displayEmail = userProfile?.email || defaultProfile.email;
  const displayInitials =
    displayName
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || defaultProfile.initials;

  return (
    <div className="portal-workspace min-h-screen bg-[#FAFAF9] flex flex-col">
      {/* Compact h-12 Hairline Topbar */}
      <header className="sticky top-0 z-40 w-full h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden text-slate-600 hover:text-[#0B1F3A] p-1 rounded-lg border border-slate-200/80 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <X strokeWidth={1.35} className="w-4 h-4" />
              ) : (
                <Menu strokeWidth={1.35} className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:inline-flex text-slate-500 hover:text-[#0B1F3A] p-1 rounded-lg border border-slate-200/80 bg-[#FAFAF9] cursor-pointer"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen strokeWidth={1.35} className="w-4 h-4" />
              ) : (
                <PanelLeftClose strokeWidth={1.35} className="w-4 h-4" />
              )}
            </button>

            <Link href="/" className="flex items-center gap-2 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/medbridge-logo.webp"
                alt="MedBridge India Logo"
                className="w-6 h-6 object-contain shrink-0"
              />
              <span className="hidden sm:inline font-medium text-sm text-[#0B1F3A] tracking-tight">
                MedBridge <span className="text-[#0B5C4C]">India</span>
              </span>
            </Link>

            <div className="h-4 w-px bg-slate-200 hidden sm:block shrink-0" />

            <nav
              className="flex items-center gap-1 text-sm text-slate-500 overflow-hidden"
              aria-label="Breadcrumb"
            >
              <Link
                href={roleConfig.homeLink}
                className="hover:text-[#0B5C4C] font-semibold text-[#0B1F3A] truncate"
              >
                {roleConfig.title}
              </Link>
              {caseNumber && (
                <>
                  <ChevronRight
                    strokeWidth={1.35}
                    className="w-3.5 h-3.5 text-slate-300 shrink-0"
                  />
                  <span className="font-mono text-[#0B5C4C] font-medium shrink-0">
                    {caseNumber}
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden md:inline-flex items-center px-2 py-0.5 rounded-md text-sm font-semibold border ${roleConfig.color}`}
            >
              {roleConfig.badge}
            </span>

            <CurrencySelector />
            <NotificationBell />

            <div className="relative shrink-0" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-7 h-7 rounded-lg bg-[#0B1F3A] text-white font-medium text-sm hover:bg-[#0B5C4C] flex items-center justify-center transition cursor-pointer"
                title={`${displayName} (${displayEmail})`}
              >
                {displayInitials}
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl  border border-slate-200/80 py-2 z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="font-medium text-sm text-[#0B1F3A] truncate">
                      {displayName}
                    </div>
                    <div className="text-sm text-slate-500 truncate">
                      {displayEmail}
                    </div>
                    <span
                      className={`inline-block mt-1.5 text-sm px-1.5 py-0.5 rounded-md border font-semibold ${roleConfig.color}`}
                    >
                      {roleConfig.badge}
                    </span>
                  </div>
                  <div className="py-1 text-sm">
                    <Link
                      href={roleConfig.homeLink}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-1.5 font-medium text-slate-700 hover:bg-[#FAFAF9]"
                    >
                      <UserCircle
                        strokeWidth={1.35}
                        className="w-4 h-4 text-slate-400"
                      />
                      <span>Workspace Home</span>
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-1.5 font-medium text-slate-700 hover:bg-[#FAFAF9]"
                    >
                      <ExternalLink
                        strokeWidth={1.35}
                        className="w-4 h-4 text-slate-400"
                      />
                      <span>Public Marketplace</span>
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-1.5 font-medium text-[#0B5C4C] hover:bg-[#FAFAF9]"
                    >
                      <Users
                        strokeWidth={1.35}
                        className="w-4 h-4 text-[#0B5C4C]"
                      />
                      <span>Switch Role Account</span>
                    </Link>
                  </div>
                  <div className="pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={signingOut}
                      className="w-full flex items-center gap-2 px-3.5 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer text-left"
                    >
                      <LogOut strokeWidth={1.35} className="w-4 h-4" />
                      <span>{signingOut ? "Signing out…" : "Sign Out"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      {actionError && (
        <p
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-700"
        >
          {actionError}
        </p>
      )}

      {/* Main Split Body: w-60 Collapsible Hairline Sidebar + Dense Canvas */}
      <div className="flex-1 flex w-full">
        <aside
          className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200/80 transition-all duration-200 ${
            sidebarCollapsed ? "w-14" : "w-60"
          }`}
        >
          <div className="p-2.5 flex-1 flex flex-col justify-between gap-4">
            <nav className="space-y-0.5">
              {!sidebarCollapsed && (
                <div className="px-2.5 py-1.5 text-sm font-medium uppercase tracking-wider text-slate-400">
                  Workspace
                </div>
              )}
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition ${
                      isActive
                        ? "bg-[#0B5C4C]/10 text-[#0B5C4C] font-semibold border border-[#0B5C4C]/20"
                        : "text-slate-600 hover:bg-[#FAFAF9] hover:text-[#0B1F3A] border border-transparent font-medium"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        strokeWidth={1.35}
                        className={`w-4 h-4 shrink-0 ${isActive ? "text-[#0B5C4C]" : "text-slate-400"}`}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>
                    {!sidebarCollapsed && item.badge && (
                      <span
                        className={`text-sm px-1.5 py-0.5 rounded-md font-medium shrink-0 ${
                          isActive
                            ? "bg-[#0B5C4C] text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {!sidebarCollapsed && (
              <div className="p-3 space-y-2 border-t border-slate-200/80">
                <div className="flex items-center gap-1.5 text-[#0B5C4C] text-sm font-medium">
                  <HeartHandshake strokeWidth={1.35} className="w-4 h-4" />
                  <span>Care planning</span>
                </div>
                <p className="text-sm text-slate-500 leading-snug">
                  Visa, travel and treatment planning resources.
                </p>
                <Link
                  href="/travel-concierge"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#0B5C4C] text-white text-sm font-semibold transition"
                >
                  <PhoneCall strokeWidth={1.35} className="w-3.5 h-3.5" />
                  <span>Open care resources</span>
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/40 flex">
            <div className="w-64 bg-white h-full p-4 border-r border-slate-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <span className="font-medium text-sm text-[#0B1F3A]">
                    {roleConfig.title}
                  </span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-slate-400 p-1"
                  >
                    <X strokeWidth={1.35} className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium ${
                          isActive
                            ? "bg-[#0B5C4C]/10 text-[#0B5C4C] font-semibold"
                            : "text-slate-600"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon strokeWidth={1.35} className="w-4 h-4" />
                          {item.label}
                        </span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="w-full py-2 rounded-lg bg-rose-50 text-rose-600 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <LogOut strokeWidth={1.35} className="w-4 h-4" />
                <span>{signingOut ? "Signing out…" : "Sign Out"}</span>
              </button>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Dense Workspace Canvas */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 space-y-8 max-w-[1380px] mx-auto w-full">
          {/* Compact Hairline Page Header */}
          <div className="portal-page-heading border-b border-slate-200/80 pb-7 pt-3 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium uppercase tracking-wider text-[#0B5C4C]">
                  {roleConfig.title}
                </span>
                {stage && (
                  <span className="rounded-md border border-[#0B5C4C]/25 bg-[#0B5C4C]/8 text-[#0B5C4C] text-sm font-semibold px-2 py-0.5">
                    {stage}
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-medium text-[#0B1F3A] tracking-tight text-balance">
                {title}
              </h1>
              {subtitle && (
                <p className="pt-2 text-base text-slate-500">{subtitle}</p>
              )}
            </div>
            {actions && (
              <div className="flex items-center gap-2 shrink-0">{actions}</div>
            )}
          </div>

          <div>{children}</div>
        </main>
      </div>
    </div>
  );
}
