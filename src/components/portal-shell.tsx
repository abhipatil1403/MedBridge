'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
  Stethoscope,
  ExternalLink,
  HeartHandshake,
  ChevronDown,
} from 'lucide-react';
import { CurrencySelector } from './currency-selector';
import { NotificationBell } from './notification-bell';

export type PortalRole =
  | 'patient'
  | 'coordinator'
  | 'compliance_reviewer'
  | 'provider_owner'
  | 'local_partner'
  | 'admin';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  badgeColor?: string;
}

const ROLE_NAV: Record<
  PortalRole,
  { title: string; color: string; badge: string; homeLink: string; items: NavItem[] }
> = {
  patient: {
    title: 'Patient & Family Portal',
    color: 'bg-emerald-50 text-[#2f7b62] border-emerald-200',
    badge: 'Patient / Family Co-Decider',
    homeLink: '/patient/cases',
    items: [
      { label: 'My Care Cases', href: '/patient/cases', icon: FileText, badge: 'Active' },
      { label: 'Medical Visa & Trip', href: '/portal/visa', icon: Plane, badge: 'e-Med' },
      { label: 'Cost Comparison', href: '/cost-comparison', icon: Scale },
      { label: 'Compare Hospitals', href: '/compare', icon: ShieldCheck },
      { label: 'Book Flights & Stays', href: '/book-flights', icon: Plane },
      { label: 'Explore Hospitals', href: '/hospitals', icon: Building2 },
    ],
  },
  coordinator: {
    title: 'Operations & Care Management',
    color: 'bg-teal-50 text-teal-800 border-teal-200',
    badge: 'Clinical Coordinator',
    homeLink: '/ops/cases',
    items: [
      { label: 'Cases & Kanban', href: '/ops/cases', icon: FileText, badge: 'Live Pipeline' },
      { label: 'Phone Call Copilot', href: '/ops/copilot', icon: PhoneCall, badge: '<2s Groq AI' },
      { label: 'Hospital Registry', href: '/hospitals', icon: Building2 },
      { label: 'Specialist Directory', href: '/doctors', icon: Users },
      { label: 'Surgical Cost Catalog', href: '/treatments', icon: Scale },
    ],
  },
  provider_owner: {
    title: 'Provider & Hospital Desk',
    color: 'bg-blue-50 text-blue-800 border-blue-200',
    badge: 'Hospital Desk / Provider',
    homeLink: '/provider',
    items: [
      { label: 'Provider Command Desk', href: '/provider', icon: Building2, badge: 'IPD Portal' },
      { label: 'Operations Pipeline', href: '/ops/cases', icon: FileText },
      { label: 'Hospital Catalog', href: '/hospitals', icon: Building2 },
      { label: 'Surgical Packages Catalog', href: '/treatments', icon: Scale },
    ],
  },
  compliance_reviewer: {
    title: 'Regulatory & Ethics Workbench',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    badge: 'IMC 2002 Compliance Reviewer',
    homeLink: '/compliance',
    items: [
      { label: 'Superlative & Ethics Review', href: '/compliance', icon: ShieldCheck, badge: 'Clause 6.1' },
      { label: 'System Governance', href: '/admin', icon: Settings },
      { label: 'Directory Audit', href: '/hospitals', icon: Building2 },
    ],
  },
  local_partner: {
    title: 'Ground Logistics & Dispatch',
    color: 'bg-purple-50 text-purple-800 border-purple-200',
    badge: 'Local Ground Partner',
    homeLink: '/partner',
    items: [
      { label: 'Assigned Dispatches', href: '/partner', icon: Truck, badge: 'DPDP Privacy' },
      { label: 'Hospital Transit Hubs', href: '/hospitals', icon: Building2 },
    ],
  },
  admin: {
    title: 'System Administration & Governance',
    color: 'bg-rose-50 text-rose-800 border-rose-200',
    badge: 'System Admin',
    homeLink: '/admin',
    items: [
      { label: 'Admin Console & Taxonomy', href: '/admin', icon: Settings, badge: 'Governance' },
      { label: 'Operations Pipeline', href: '/ops/cases', icon: FileText },
      { label: 'Compliance Reviews', href: '/compliance', icon: ShieldCheck },
      { label: 'Ground Logistics', href: '/partner', icon: Truck },
    ],
  },
};

const DEFAULT_PROFILES: Record<PortalRole, { name: string; email: string; initials: string; organization?: string }> = {
  patient: { name: 'Amara Al-Mansoor', email: 'amara@demo.medbridge.in', initials: 'AA', organization: 'Self (Dubai, UAE)' },
  coordinator: { name: 'Priya Sharma', email: 'priya.ops@medbridge.in', initials: 'PS', organization: 'MedBridge International Ops' },
  provider_owner: { name: 'Dr. Rajesh Sharma', email: 'rajesh.blk@medbridge.in', initials: 'RS', organization: 'BLK-Max Super Speciality' },
  compliance_reviewer: { name: 'Dr. Ananya Sen', email: 'ananya.compliance@medbridge.in', initials: 'AS', organization: 'Ethics Board (IMC 2002)' },
  local_partner: { name: 'Delhi Mobility Logistics', email: 'delhi.mobility@medbridge.in', initials: 'DM', organization: 'Delhi Ground Logistics' },
  admin: { name: 'Siddharth Rao', email: 'siddharth.admin@medbridge.in', initials: 'SR', organization: 'MedBridge Platform Administration' },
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
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<{
    full_name?: string | null;
    email?: string;
    organization?: string | null;
  } | null>(null);

  const profileRef = useRef<HTMLDivElement>(null);
  const roleConfig = ROLE_NAV[role] || ROLE_NAV.patient;
  const defaultProfile = DEFAULT_PROFILES[role] || DEFAULT_PROFILES.patient;

  // Fetch authenticated session profile
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/current-user');
        const data = await res.json();
        if (data?.isAuthenticated && data?.profile) {
          setUserProfile(data.profile);
        }
      } catch {
        // Fallback to default role profile
      }
    };
    fetchUser();

    const handleAuthChange = () => fetchUser();
    window.addEventListener('medbridge_auth_changed', handleAuthChange);
    return () => window.removeEventListener('medbridge_auth_changed', handleAuthChange);
  }, []);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileDropdownOpen]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUserProfile(null);
      setProfileDropdownOpen(false);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('medbridge_auth_changed'));
      }
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const displayName = userProfile?.full_name || defaultProfile.name;
  const displayEmail = userProfile?.email || defaultProfile.email;
  const displayInitials =
    displayName
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || defaultProfile.initials;

  return (
    <div className="min-h-screen bg-[#f8faf9] flex flex-col">
      {/* 1. Single Topbar: h-16 bg-white border-b border-[#e5e7eb] px-4 sm:px-6 */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#e5e7eb] shadow-2xs">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          
          {/* Left: Mobile Trigger + MedBridge Logo Mark + Dynamic Breadcrumb Path */}
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden text-gray-600 hover:text-gray-900 p-1.5 rounded-xl border border-gray-200"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* MedBridge Logo Mark */}
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <div className="w-8 h-8 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center font-black text-xs shadow-xs group-hover:scale-105 transition">
                MB
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-extrabold text-sm text-[#0f1b2d] leading-none">
                  MedBridge <span className="text-[#2f7b62]">India</span>
                </span>
                <span className="text-[9px] text-gray-400 font-medium leading-tight mt-0.5">
                  Accredited Care Gateway
                </span>
              </div>
            </Link>

            {/* Breadcrumb Separator */}
            <div className="h-5 w-px bg-gray-200 hidden sm:block shrink-0" />

            {/* Dynamic Breadcrumbs */}
            <nav className="flex items-center gap-1.5 text-xs text-gray-500 overflow-hidden" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-[#2f7b62] hidden md:inline shrink-0">
                MedBridge
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300 hidden md:inline shrink-0" />
              <Link
                href={roleConfig.homeLink}
                className="hover:text-[#2f7b62] font-semibold text-gray-700 truncate"
              >
                {roleConfig.title}
              </Link>
              {caseNumber && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                  <span className="font-mono text-[#2f7b62] font-bold shrink-0">{caseNumber}</span>
                </>
              )}
            </nav>
          </div>

          {/* Right: Role Capsule Badge + Currency Selector + Notifications + User Avatar Popover */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Role Capsule Badge */}
            <span
              className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${roleConfig.color}`}
            >
              {roleConfig.badge}
            </span>

            {/* Global Currency Selector */}
            <div className="shrink-0">
              <CurrencySelector />
            </div>

            {/* Notification Bell */}
            <div className="shrink-0">
              <NotificationBell />
            </div>

            {/* User Profile Avatar Dropdown */}
            <div className="relative shrink-0" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-9 h-9 rounded-full bg-[#0f1b2d] text-emerald-400 font-bold text-xs border border-gray-700 hover:border-[#2f7b62] flex items-center justify-center transition shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2f7b62]"
                title={`${displayName} (${displayEmail})`}
                aria-label="User account menu"
              >
                {displayInitials}
              </button>

              {/* Profile Dropdown Popover */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* User Info Header */}
                  <div className="px-4 py-2 border-b border-gray-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#0f1b2d] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                        {displayInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs text-[#0f1b2d] truncate">
                          {displayName}
                        </div>
                        <div className="text-[10px] text-gray-500 truncate">{displayEmail}</div>
                      </div>
                    </div>
                    <div className="mt-2">
                      <span className="inline-block text-[9px] bg-[#f0fdfa] text-[#2f7b62] border border-[#2f7b62]/20 px-2 py-0.5 rounded-full font-bold">
                        {roleConfig.badge}
                      </span>
                    </div>
                  </div>

                  {/* Links */}
                  <div className="py-1">
                    <Link
                      href={roleConfig.homeLink}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#2f7b62] transition"
                    >
                      <UserCircle className="w-4 h-4 text-gray-400" />
                      <span>My Workspace & Cases</span>
                    </Link>

                    <Link
                      href="/"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#2f7b62] transition"
                    >
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                      <span>Public Hospital Directory</span>
                    </Link>
                  </div>

                  {/* Sign Out */}
                  <div className="pt-1 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer text-left"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Main Workspace Layout (Sidebar + Content) */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6">
        {/* Desktop Sidebar (256px wide) */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 space-y-4">
          {/* Workspace Navigation Links */}
          <nav className="bg-white rounded-2xl p-2.5 border border-gray-200 shadow-xs space-y-1">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Workspace Navigation
            </div>
            {roleConfig.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#e6f4f1] text-[#2f7b62] border-l-4 border-[#2f7b62] font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-l-4 border-transparent font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#2f7b62]' : 'text-gray-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${
                        isActive
                          ? 'bg-[#2f7b62] text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Clean 24/7 International Care Desk Contact */}
          <div className="bg-gradient-to-br from-[#0f1b2d] to-[#17253a] rounded-2xl p-4 text-white space-y-2.5 shadow-xs border border-gray-800">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
              <HeartHandshake className="w-4 h-4 text-emerald-400" />
              <span>24/7 Care Concierge</span>
            </div>
            <p className="text-[11px] text-gray-300 leading-relaxed">
              Assisting international patients with hospital admissions, airport ambulances & visa letters.
            </p>
            <div className="pt-1">
              <a
                href="https://wa.me/911140844500"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition shadow-xs"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>+91 11 4084 4500</span>
              </a>
            </div>
          </div>
        </aside>

        {/* Mobile Slide-over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex">
            <div className="w-72 bg-white h-full p-5 space-y-4 shadow-2xl flex flex-col justify-between animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="font-extrabold text-sm text-[#0f1b2d]">{roleConfig.title}</div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-1">
                  Workspace Navigation
                </div>

                <nav className="space-y-1">
                  {roleConfig.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${
                          isActive
                            ? 'bg-[#e6f4f1] text-[#2f7b62] border-l-4 border-[#2f7b62] font-semibold'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-md font-bold">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-3">
                <div className="text-[11px] text-gray-500">
                  Signed in as <strong className="text-gray-800">{displayName}</strong>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gray-100 hover:bg-rose-50 text-rose-600 text-xs font-bold transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Primary Content Column */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* Header Banner */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f7b62]">
                  {roleConfig.title}
                </span>
                {stage && (
                  <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-200">
                    {stage}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0f1b2d] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-gray-600 max-w-2xl leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
          </div>

          {/* Children Viewport */}
          <div>{children}</div>
        </main>
      </div>
    </div>
  );
}
