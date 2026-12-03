'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Menu,
  X,
  Search,
  Sparkles,
  FileCheck2,
  UserCircle,
  User,
  LogOut,
  Star,
  ArrowRight,
  Plane,
  HeartPulse,
  Scale,
} from 'lucide-react';
import { CurrencySelector } from '@/components/currency-selector';
import { PriceDisplay } from '@/components/price-display';
import { NotificationBell } from '@/components/notification-bell';

interface UserProfile {
  id: string;
  email: string;
  full_name?: string | null;
  role: string;
  country?: string | null;
  organization?: string | null;
}

const ROLE_META: Record<string, { label: string; badgeColor: string; homeLink: string }> = {
  patient: {
    label: 'Patient',
    badgeColor: 'bg-[#0B5C4C]/10 text-[#0B5C4C] border-[#0B5C4C]/25',
    homeLink: '/patient/cases',
  },
  family_co_decider: {
    label: 'Family Decider',
    badgeColor: 'bg-[#0B5C4C]/10 text-[#0B5C4C] border-[#0B5C4C]/25',
    homeLink: '/patient/cases',
  },
  provider_owner: {
    label: 'Hospital Provider',
    badgeColor: 'bg-[#0B1F3A]/10 text-[#0B1F3A] border-[#0B1F3A]/20',
    homeLink: '/provider',
  },
  coordinator: {
    label: 'Care Coordinator',
    badgeColor: 'bg-[#14826D]/10 text-[#0B5C4C] border-[#14826D]/25',
    homeLink: '/ops/cases',
  },
  case_manager: {
    label: 'Case Manager',
    badgeColor: 'bg-[#14826D]/10 text-[#0B5C4C] border-[#14826D]/25',
    homeLink: '/ops/cases',
  },
  compliance_reviewer: {
    label: 'Compliance Officer',
    badgeColor: 'bg-[#D99B26]/10 text-[#9A6B11] border-[#D99B26]/30',
    homeLink: '/compliance',
  },
  local_partner: {
    label: 'Ground Logistics',
    badgeColor: 'bg-slate-100 text-[#0B1F3A] border-slate-300',
    homeLink: '/partner',
  },
  admin: {
    label: 'System Admin',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    homeLink: '/admin',
  },
};

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [compareCount, setCompareCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    treatments: any[];
    hospitals: any[];
    doctors: any[];
  } | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/auth/current-user');
      const data = await res.json();
      if (data?.isAuthenticated && data?.profile) {
        setUserProfile(data.profile);
      } else {
        setUserProfile(null);
      }
    } catch {
      setUserProfile(null);
    }
  };

  const updateCompareCount = () => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      setCompareCount(stored ? JSON.parse(stored).length : 0);
    } catch {
      setCompareCount(0);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    updateCompareCount();

    const handleAuthChanged = () => fetchCurrentUser();
    window.addEventListener('storage', updateCompareCount);
    window.addEventListener('medbridge_compare_updated', updateCompareCount);
    window.addEventListener('medbridge_auth_changed', handleAuthChanged);

    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('storage', updateCompareCount);
      window.removeEventListener('medbridge_compare_updated', updateCompareCount);
      window.removeEventListener('medbridge_auth_changed', handleAuthChanged);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults(null);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setSearchResults(data);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setSearchLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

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

  const currentRole = userProfile?.role || null;
  const roleMeta = currentRole ? ROLE_META[currentRole] || ROLE_META.patient : null;

  const isPortalRoute =
    pathname.startsWith('/patient') ||
    pathname.startsWith('/ops') ||
    pathname.startsWith('/provider') ||
    pathname.startsWith('/compliance') ||
    pathname.startsWith('/partner') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/portal');

  if (isPortalRoute) {
    return null;
  }

  const navLinks = [
    { href: '/treatments', label: 'Treatments' },
    { href: '/hospitals', label: 'Hospitals' },
    { href: '/doctors', label: 'Specialists' },
    { href: '/cost-comparison', label: 'Cost Calculator' },
    { href: '/medical-visa', label: 'Visa & Travel' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="container-custom h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: MedBridge Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/medbridge-logo.webp"
            alt="MedBridge India Logo"
            className="w-7 h-7 object-contain shrink-0"
          />
          <span className="text-sm sm:text-base font-bold text-[#0B1F3A] tracking-tight whitespace-nowrap">
            MedBridge <span className="text-[#0B5C4C]">India</span>
          </span>
        </Link>

        {/* Center Navigation Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-medium text-slate-600 whitespace-nowrap">
          {navLinks.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition hover:text-[#0B5C4C] ${
                  isActive ? 'text-[#0B5C4C] font-semibold' : 'text-slate-600'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Search trigger + Currency Switcher + Compare(N) + Notifications + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Compact Search Popover Trigger */}
          <div ref={searchContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="h-8 px-2.5 rounded-lg border border-slate-200/80 bg-[#FAFAF9] hover:border-[#0B5C4C] text-slate-500 hover:text-[#0B1F3A] flex items-center gap-1.5 text-xs transition cursor-pointer"
              aria-label="Quick Search"
              title="Search Hospitals, Doctors & Procedures"
            >
              <Search strokeWidth={1.35} className="h-3.5 w-3.5" />
              <span className="hidden xl:inline text-[11px] font-medium">Search</span>
            </button>

            {searchOpen && (
              <div className="absolute top-full right-0 mt-2 w-[340px] sm:w-[420px] max-w-[calc(100vw-24px)] bg-white rounded-xl border border-slate-200/80 shadow-lg p-3 z-50">
                <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                  <Search strokeWidth={1.35} className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Procedure, hospital, or specialist..."
                    className="w-full bg-[#FAFAF9] border border-slate-200/80 focus:border-[#0B5C4C] pl-9 pr-20 py-2 rounded-lg text-xs text-[#0B1F3A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="absolute right-1 bg-[#0B5C4C] hover:bg-[#14826D] text-white px-3 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer"
                  >
                    Go
                  </button>
                </form>

                {searchQuery.trim().length >= 2 && (
                  <div className="mt-2.5 max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {searchLoading && (
                      <div className="py-3 text-center text-slate-500">Searching registry...</div>
                    )}
                    {searchResults?.treatments?.slice(0, 3).map((t) => (
                      <Link
                        key={t.id}
                        href={`/treatments?q=${encodeURIComponent(t.treatment_name)}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between py-2 px-1.5 hover:bg-[#FAFAF9] rounded-lg"
                      >
                        <div>
                          <div className="font-semibold text-[#0B1F3A]">{t.treatment_name}</div>
                          <div className="text-[10px] text-slate-500">{t.specialty_name}</div>
                        </div>
                        <PriceDisplay amountUsd={t.min_cost_usd} maxAmountUsd={t.max_cost_usd} size="xs" className="text-[#0B5C4C]" />
                      </Link>
                    ))}
                    {searchResults?.hospitals?.slice(0, 3).map((h) => (
                      <Link
                        key={h.id}
                        href={`/hospital/${h.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between py-2 px-1.5 hover:bg-[#FAFAF9] rounded-lg"
                      >
                        <div>
                          <div className="font-semibold text-[#0B1F3A]">{h.name}</div>
                          <div className="text-[10px] text-slate-500">{h.city}, India</div>
                        </div>
                        {h.public_rating && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-700">
                            <Star strokeWidth={1.35} className="w-3 h-3 text-[#D99B26] fill-[#D99B26]" />
                            {h.public_rating}
                          </span>
                        )}
                      </Link>
                    ))}
                    {searchResults?.doctors?.slice(0, 3).map((d) => (
                      <Link
                        key={d.id}
                        href={`/doctor/${d.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between py-2 px-1.5 hover:bg-[#FAFAF9] rounded-lg"
                      >
                        <div>
                          <div className="font-semibold text-[#0B1F3A]">{d.full_name}</div>
                          <div className="text-[10px] text-slate-500">{d.specialty}</div>
                        </div>
                        <PriceDisplay amountUsd={d.teleconsult_fee_usd || 35} size="xs" className="text-[#0B1F3A]" />
                      </Link>
                    ))}
                    <div className="pt-2">
                      <Link
                        href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                        onClick={() => setSearchOpen(false)}
                        className="w-full py-1.5 rounded-lg bg-[#0B5C4C]/8 text-[#0B5C4C] font-semibold flex items-center justify-center gap-1"
                      >
                        <span>View all results</span>
                        <ArrowRight strokeWidth={1.35} className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 10-Currency Switcher Pill */}
          <CurrencySelector />

          {/* Compare (N) Tray Trigger */}
          <Link
            href="/compare"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200/80 bg-white hover:border-[#0B5C4C] text-xs font-semibold text-[#0B1F3A] transition"
          >
            <Scale strokeWidth={1.35} className="w-3.5 h-3.5 text-[#0B5C4C]" />
            <span>Compare</span>
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-md bg-[#0B5C4C]/10 text-[#0B5C4C] text-[10px] font-bold tabular-nums">
              {compareCount}
            </span>
          </Link>

          {/* Notification Bell */}
          {userProfile && <NotificationBell />}

          {/* Role / Profile Switcher */}
          <div ref={profileDropdownRef} className="relative shrink-0">
            {!userProfile ? (
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="h-8 px-2.5 rounded-lg border border-[#0B5C4C]/30 bg-[#0B5C4C] hover:bg-[#14826D] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="Account & Role Portal Menu"
              >
                <UserCircle strokeWidth={1.35} className="w-4 h-4" />
                <span className="hidden sm:inline">Portals</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="h-8 px-2.5 rounded-lg border border-slate-200/80 bg-[#0B1F3A] text-white flex items-center gap-1.5 text-xs font-semibold hover:bg-[#0B5C4C] transition cursor-pointer"
                title="My Profile & Role Switcher"
              >
                <span className="w-5 h-5 rounded-md bg-[#14826D] text-white flex items-center justify-center text-[10px] font-bold uppercase">
                  {userProfile.full_name?.charAt(0) || userProfile.email.charAt(0)}
                </span>
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {roleMeta?.label || 'Account'}
                </span>
              </button>
            )}

            {profileDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-xl bg-white shadow-lg border border-slate-200/80 p-3.5 z-50 space-y-2.5">
                {!userProfile ? (
                  <>
                    <div className="pb-2 border-b border-slate-100">
                      <div className="font-bold text-xs text-[#0B1F3A]">MedBridge Access & Role Portals</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">Sign in as Patient, Coordinator, Hospital, or Admin</p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        href="/login"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="bg-[#0B5C4C] hover:bg-[#14826D] text-white py-2 rounded-lg text-xs font-semibold text-center"
                      >
                        Sign In
                      </Link>
                      <Link
                        href="/signup"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="bg-[#FAFAF9] hover:bg-slate-100 text-[#0B1F3A] border border-slate-200/80 py-2 rounded-lg text-xs font-semibold text-center"
                      >
                        Create Account
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 pt-2 space-y-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          window.dispatchEvent(new CustomEvent('open_quote_modal', { detail: {} }));
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FAFAF9] text-slate-700 font-medium text-left cursor-pointer"
                      >
                        <Sparkles strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                        <span>Request Treatment Quote</span>
                      </button>
                      <Link
                        href="/compare"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[#FAFAF9] text-slate-700 font-medium"
                      >
                        <span className="flex items-center gap-2">
                          <HeartPulse strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                          <span>Compare Hospitals</span>
                        </span>
                        <span className="text-[10px] font-bold text-[#0B5C4C]">{compareCount}</span>
                      </Link>
                      <Link
                        href="/book-flights"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FAFAF9] text-slate-700 font-medium"
                      >
                        <Plane strokeWidth={1.35} className="w-4 h-4 text-[#0B5C4C]" />
                        <span>Flights & Recovery Stays</span>
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="pb-2 border-b border-slate-100">
                      <div className="font-bold text-xs text-[#0B1F3A] truncate">
                        {userProfile.full_name || 'Authenticated User'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{userProfile.email}</div>
                      {roleMeta && (
                        <span className={`inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${roleMeta.badgeColor}`}>
                          {roleMeta.label}
                        </span>
                      )}
                    </div>
                    {roleMeta && (
                      <Link
                        href={roleMeta.homeLink}
                        onClick={() => setProfileDropdownOpen(false)}
                        className="w-full bg-[#0B5C4C] hover:bg-[#14826D] text-white py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Building2 strokeWidth={1.35} className="w-4 h-4" />
                        <span>Open {roleMeta.label} Portal</span>
                      </Link>
                    )}
                    <div className="space-y-1 text-xs">
                      <Link
                        href="/profile"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FAFAF9] text-slate-700 font-medium"
                      >
                        <User strokeWidth={1.35} className="w-4 h-4 text-slate-400" />
                        <span>Profile & Settings</span>
                      </Link>
                      {(currentRole === 'patient' || currentRole === 'family_co_decider') && (
                        <Link
                          href="/patient/cases"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FAFAF9] text-slate-700 font-medium"
                        >
                          <FileCheck2 strokeWidth={1.35} className="w-4 h-4 text-slate-400" />
                          <span>My Cases & Quotes</span>
                        </Link>
                      )}
                    </div>
                    <div className="border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        <LogOut strokeWidth={1.35} className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden h-8 w-8 rounded-lg border border-slate-200/80 text-[#0B1F3A] hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X strokeWidth={1.35} className="w-4 h-4" /> : <Menu strokeWidth={1.35} className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200/80 bg-white px-4 py-4 space-y-2 text-xs">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#0B1F3A] hover:bg-[#FAFAF9]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/compare"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between px-3 py-2 rounded-lg font-semibold text-[#0B1F3A] hover:bg-[#FAFAF9]"
          >
            <span>Compare Shortlist</span>
            <span className="bg-[#0B5C4C]/10 text-[#0B5C4C] px-2 py-0.5 rounded-md font-bold">{compareCount}</span>
          </Link>
          <div className="pt-2 border-t border-slate-100 flex gap-2">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2 rounded-lg border border-slate-200/80 font-semibold text-[#0B1F3A]"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.dispatchEvent(new CustomEvent('open_quote_modal', { detail: {} }));
              }}
              className="flex-1 py-2 rounded-lg bg-[#0B5C4C] text-white font-semibold"
            >
              Request Quote
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
