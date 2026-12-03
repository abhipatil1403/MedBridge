'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Stethoscope,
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
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    homeLink: '/patient/cases',
  },
  family_co_decider: {
    label: 'Family Decider',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    homeLink: '/patient/cases',
  },
  provider_owner: {
    label: 'Hospital Provider',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    homeLink: '/provider',
  },
  coordinator: {
    label: 'Care Coordinator',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    homeLink: '/ops/cases',
  },
  case_manager: {
    label: 'Case Manager',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    homeLink: '/ops/cases',
  },
  compliance_reviewer: {
    label: 'Compliance Officer',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    homeLink: '/compliance',
  },
  local_partner: {
    label: 'Ground Logistics',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    homeLink: '/partner',
  },
  admin: {
    label: 'System Admin',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    homeLink: '/admin',
  },
};

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [compareCount, setCompareCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    treatments: any[];
    hospitals: any[];
    doctors: any[];
    specialties: any[];
  } | null>(null);

  // Authenticated Profile State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const pathname = usePathname();
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch current authenticated user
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

  // Listen to compare items count & auth
  const updateCompareCount = () => {
    try {
      const stored = localStorage.getItem('medbridge_compare_items');
      if (stored) {
        setCompareCount(JSON.parse(stored).length);
      } else {
        setCompareCount(0);
      }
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
        setSearchFocused(false);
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

  // Re-fetch user on navigation
  useEffect(() => {
    fetchCurrentUser();
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [pathname]);

  // Debounced search querying /api/search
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
    setSearchFocused(false);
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

  // Quick fallback suggestions when query is empty
  const defaultSuggestions = [
    { title: 'Coronary Artery Bypass (CABG)', type: 'Procedure', link: '/treatments?q=CABG' },
    { title: 'Total Knee Replacement (Robotic)', type: 'Procedure', link: '/treatments?q=Knee' },
    { title: 'Living Donor Liver Transplant', type: 'Procedure', link: '/treatments?q=Liver' },
    { title: 'BLK-Max Super Speciality Hospital', type: 'Hospital (Delhi)', link: '/hospital/blk-max-super-speciality-hospital-delhi' },
    { title: 'Medanta - The Medicity', type: 'Hospital (Gurgaon)', link: '/hospital/medanta-the-medicity-gurgaon' },
    { title: 'Dr. Rajesh Sharma', type: 'Cardiothoracic Surgeon', link: '/doctors?q=Rajesh' },
  ];

  const currentRole = userProfile?.role || null;
  const roleMeta = currentRole ? ROLE_META[currentRole] || ROLE_META.patient : null;

  // On portal routes (Patient, Ops, Provider, Compliance, Partner, Admin), hide public marketing navbar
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

  return (
    <div className="sticky top-0 z-50 bg-white">
      {/* 1. Main Navigation Bar (64px height, sticky top-0, no overflow clipping) */}
      <header className="w-full bg-white border-b border-[#e5e7eb]">
        <div className="w-full max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
          
          {/* Left Brand Block (Flush Left, Responsive Subtitle) */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#2f7b62] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
              <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base lg:text-lg font-bold text-[#212529] whitespace-nowrap leading-tight">
                <span>MedBridge</span> <span className="text-[#2f7b62]">India</span>
              </div>
              <p className="hidden sm:block text-[11px] text-[#6c757d] whitespace-nowrap leading-none mt-0.5">
                International Healthcare
              </p>
            </div>
          </Link>

          {/* Center Navigation Links (Clean Desktop Only, lg:flex, zero icons) */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 whitespace-nowrap text-sm font-medium text-[#212529]">
            <Link
              href="/treatments"
              className={`transition hover:text-[#2f7b62] ${
                pathname === '/treatments' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              Treatments
            </Link>

            <Link
              href="/hospitals"
              className={`transition hover:text-[#2f7b62] ${
                pathname === '/hospitals' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              Hospitals
            </Link>

            <Link
              href="/doctors"
              className={`transition hover:text-[#2f7b62] ${
                pathname === '/doctors' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              Specialists
            </Link>

            <Link
              href="/cost-comparison"
              className={`transition hover:text-[#2f7b62] ${
                pathname === '/cost-comparison' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              Cost Comparison
            </Link>

            <Link
              href="/book-flights"
              className={`transition hover:text-[#2f7b62] ${
                pathname === '/book-flights' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              Flights & Stays
            </Link>

            <Link
              href="/compare"
              className={`transition hover:text-[#2f7b62] flex items-center gap-1.5 ${
                pathname === '/compare' ? 'text-[#2f7b62] font-semibold' : 'text-[#212529]'
              }`}
            >
              <span>Compare</span>
              {compareCount > 0 && (
                <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full leading-none">
                  {compareCount}
                </span>
              )}
            </Link>
          </nav>

          {/* Right Controls: Currency Switcher + Single Profile Icon + Mobile Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* 1. Compact Currency Switcher */}
            <CurrencySelector />

            {/* 1.5 Notification Bell (Authenticated Users) */}
            {userProfile && <NotificationBell />}

            {/* 2. Single Profile Icon & Floating Popover */}
            <div ref={profileDropdownRef} className="relative shrink-0">
              {!userProfile ? (
                // Guest Profile Button
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#f0fdfa] border border-[#a7e8d0] text-[#2f7b62] hover:bg-[#2f7b62] hover:text-white flex items-center justify-center transition shadow-2xs shrink-0 cursor-pointer"
                  title="Account & Portal Menu"
                  aria-label="User Account Menu"
                >
                  <UserCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              ) : (
                // Authenticated Avatar Button
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#2f7b62] text-white flex items-center justify-center font-bold text-xs sm:text-sm uppercase shadow-sm border border-emerald-600 hover:scale-105 transition shrink-0 cursor-pointer"
                  title="My Profile & Workspace"
                  aria-label="User Profile Menu"
                >
                  <span>{userProfile.full_name?.charAt(0) || userProfile.email.charAt(0)}</span>
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400 border-2 border-white" />
                </button>
              )}

              {/* Floating Profile Popover (Strictly right-0 and max-w-[calc(100vw-24px)] to never overflow) */}
              {profileDropdownOpen && (
                <div className="absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-2xl bg-white shadow-xl border border-[#e5e7eb] p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {!userProfile ? (
                    // GUEST POPOVER
                    <div className="space-y-3">
                      <div>
                        <h4 className="font-extrabold text-sm text-[#0f1b2d]">Welcome to MedBridge India</h4>
                        <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                          Your trusted international healthcare companion
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <Link
                          href="/login"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 rounded-xl text-xs font-bold text-center block shadow-sm transition"
                        >
                          Sign In
                        </Link>
                        <Link
                          href="/signup"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="w-full bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200 py-2 rounded-xl text-xs font-semibold text-center block transition"
                        >
                          Create Account
                        </Link>
                      </div>

                      <div className="border-t border-gray-100 pt-2 space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            if (typeof window !== 'undefined') {
                              window.dispatchEvent(new CustomEvent('open_quote_modal', { detail: {} }));
                            }
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold text-left transition cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-[#2f7b62]" />
                          <span>Request Free Treatment Quote</span>
                        </button>

                        <Link
                          href="/compare"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                        >
                          <span className="flex items-center gap-2.5">
                            <HeartPulse className="w-4 h-4 text-[#2f7b62]" />
                            <span>Saved Compare List</span>
                          </span>
                          {compareCount > 0 && (
                            <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                              {compareCount}
                            </span>
                          )}
                        </Link>

                        <Link
                          href="/portal/visa"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                        >
                          <Plane className="w-4 h-4 text-[#2f7b62]" />
                          <span>Medical Visa & Trip Guide</span>
                        </Link>

                        <Link
                          href="/book-flights"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                        >
                          <Building2 className="w-4 h-4 text-[#2f7b62]" />
                          <span>Medical Flights & Stays</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    // LOGGED-IN POPOVER
                    <div className="space-y-3">
                      <div className="pb-2 border-b border-gray-100">
                        <div className="font-extrabold text-sm text-[#0f1b2d] truncate">
                          {userProfile.full_name || 'Authenticated User'}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate">{userProfile.email}</div>
                        {roleMeta && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${roleMeta.badgeColor}`}>
                              {roleMeta.label}
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span className="text-[10px] text-emerald-700 font-semibold">Active</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {roleMeta && (
                          <Link
                            href={roleMeta.homeLink}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2 px-3 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-sm transition"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            <span>Open {roleMeta.label} Dashboard</span>
                          </Link>
                        )}

                        <div className="space-y-1 pt-1 text-xs">
                          <Link
                            href="/profile"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                          >
                            <User className="w-4 h-4 text-gray-400" />
                            <span>My Profile & Settings</span>
                          </Link>

                          {(currentRole === 'patient' || currentRole === 'family_co_decider') && (
                            <>
                              <Link
                                href="/patient/cases"
                                onClick={() => setProfileDropdownOpen(false)}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                              >
                                <FileCheck2 className="w-4 h-4 text-gray-400" />
                                <span>My Cases & Quotes</span>
                              </Link>

                              <Link
                                href="/portal/visa"
                                onClick={() => setProfileDropdownOpen(false)}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold transition"
                              >
                                <Plane className="w-4 h-4 text-gray-400" />
                                <span>Medical Visa & Trip Guide</span>
                              </Link>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setProfileDropdownOpen(false);
                              if (typeof window !== 'undefined') {
                                window.dispatchEvent(new CustomEvent('open_quote_modal', { detail: {} }));
                              }
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#f0fdfa] text-gray-700 hover:text-[#2f7b62] font-semibold text-left transition cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4 text-[#2f7b62]" />
                            <span>Request Free Treatment Quote</span>
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-gray-100 pt-2">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 transition text-xs font-semibold cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-8 h-8 sm:w-10 sm:h-10 rounded-xl border border-gray-200 text-gray-700 hover:text-gray-900 hover:bg-gray-50 flex items-center justify-center transition shrink-0 cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Sub-Header Universal Omnisearch Bar (Full-Bleed #0f1b2d Dark Navy) */}
      <div className="bg-[#0f1b2d] border-b border-gray-800 py-2.5 sm:py-3 shadow-inner">
        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
          <div ref={searchContainerRef} className="relative max-w-4xl mx-auto">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search disease, procedure (e.g., CABG, Knee Replacement), doctor, or JCI/NABH hospital in India..."
                className="w-full bg-white border border-[#dee2e6] hover:border-[#2f7b62] focus:border-[#2f7b62] pl-11 pr-24 py-2.5 rounded-full text-xs sm:text-sm text-gray-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#2f7b62]/20 transition"
              />
              <button
                type="submit"
                className="absolute right-1.5 bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer"
              >
                Search
              </button>
            </form>

            {/* Live Omnisearch Dropdown with Parallel API Categorization */}
            {searchFocused && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 p-3 z-50 text-xs animate-in fade-in duration-150 max-h-[460px] overflow-y-auto">
                {/* 1. If Searching and has results */}
                {searchQuery.trim().length >= 2 ? (
                  <div className="space-y-3">
                    {searchLoading && (
                      <div className="py-4 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-[#2f7b62] border-t-transparent rounded-full animate-spin" />
                        <span>Searching accredited hospitals, specialists, and packages...</span>
                      </div>
                    )}

                    {searchResults && (
                      <>
                        {/* Treatments Category */}
                        {searchResults.treatments?.length > 0 && (
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2 pb-1.5 border-b border-gray-100 flex items-center justify-between">
                              <span>Treatments & Cost Packages</span>
                              <span className="text-[#2f7b62]">Indicative Benchmarks</span>
                            </div>
                            <div className="divide-y divide-gray-50 pt-1">
                              {searchResults.treatments.slice(0, 3).map((t) => (
                                <Link
                                  key={t.id}
                                  href={`/treatments?q=${encodeURIComponent(t.treatment_name)}`}
                                  onClick={() => setSearchFocused(false)}
                                  className="flex items-center justify-between p-2 rounded-xl hover:bg-[#f0fdfa] transition group"
                                >
                                  <div>
                                    <div className="font-semibold text-gray-900 group-hover:text-[#2f7b62]">
                                      {t.treatment_name}
                                    </div>
                                    <div className="text-[10px] text-gray-500">
                                      {t.specialty_name} {t.hospital?.name ? `• ${t.hospital.name}` : ''}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <PriceDisplay
                                      amountUsd={t.min_cost_usd}
                                      maxAmountUsd={t.max_cost_usd}
                                      size="xs"
                                      className="text-[#2f7b62]"
                                    />
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Hospitals Category */}
                        {searchResults.hospitals?.length > 0 && (
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2 pb-1.5 border-b border-gray-100 flex items-center justify-between">
                              <span>Accredited Hospitals</span>
                              <span className="text-blue-600">JCI & NABH Verified</span>
                            </div>
                            <div className="divide-y divide-gray-50 pt-1">
                              {searchResults.hospitals.slice(0, 3).map((h) => (
                                <Link
                                  key={h.id}
                                  href={`/hospital/${h.slug}`}
                                  onClick={() => setSearchFocused(false)}
                                  className="flex items-center justify-between p-2 rounded-xl hover:bg-[#f0fdfa] transition group"
                                >
                                  <div>
                                    <div className="font-semibold text-gray-900 group-hover:text-[#2f7b62]">
                                      {h.name}
                                    </div>
                                    <div className="text-[10px] text-gray-500 flex items-center gap-1.5">
                                      <span>{h.city}, India</span>
                                      {h.accreditations?.slice(0, 2).map((acc: string) => (
                                        <span
                                          key={acc}
                                          className="bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded text-[9px] font-bold"
                                        >
                                          {acc}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="text-right flex flex-col items-end gap-1">
                                    <PriceDisplay amountUsd={4200} size="xs" className="text-[#2f7b62]" />
                                    {h.public_rating && (
                                      <div className="flex items-center gap-1 text-[11px] font-bold text-gray-700 bg-gray-50 px-2 py-0.5 rounded-lg border border-gray-200">
                                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                        <span>{h.public_rating}</span>
                                      </div>
                                    )}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Specialists Category */}
                        {searchResults.doctors?.length > 0 && (
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2 pb-1.5 border-b border-gray-100 flex items-center justify-between">
                              <span>Specialists & Surgeons</span>
                              <span className="text-purple-600">Verified Credentials</span>
                            </div>
                            <div className="divide-y divide-gray-50 pt-1">
                              {searchResults.doctors.slice(0, 3).map((d) => (
                                <Link
                                  key={d.id}
                                  href={`/doctor/${d.slug}`}
                                  onClick={() => setSearchFocused(false)}
                                  className="flex items-center justify-between p-2 rounded-xl hover:bg-[#f0fdfa] transition group"
                                >
                                  <div>
                                    <div className="font-semibold text-gray-900 group-hover:text-[#2f7b62]">
                                      {d.full_name}
                                    </div>
                                    <div className="text-[10px] text-gray-500">
                                      {d.specialty} • {d.hospital_affiliation_name || d.city}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-[10px] text-gray-400">Consult Fee</div>
                                    <PriceDisplay
                                      amountUsd={d.teleconsult_fee_usd || 35}
                                      size="xs"
                                      className="text-gray-900"
                                    />
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* No results notice */}
                        {searchResults.treatments?.length === 0 &&
                          searchResults.hospitals?.length === 0 &&
                          searchResults.doctors?.length === 0 &&
                          !searchLoading && (
                            <div className="p-4 text-center text-gray-500 text-xs">
                              No direct matches found for &quot;{searchQuery}&quot;. Press Search to view complete results.
                            </div>
                          )}

                        {/* Bottom action: View all results page */}
                        <div className="pt-2 border-t border-gray-100">
                          <Link
                            href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                            onClick={() => setSearchFocused(false)}
                            className="w-full bg-[#f0fdfa] hover:bg-[#e0f7f3] text-[#2f7b62] py-2 px-3 rounded-xl font-bold text-center block transition flex items-center justify-center gap-1.5"
                          >
                            <span>View all search results for &quot;{searchQuery}&quot;</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  // Default Popular Suggestions
                  <div>
                    <div className="flex items-center justify-between px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                      <span>Suggested Procedures & Accredited Providers</span>
                      <span className="text-[#2f7b62]">Direct Navigation</span>
                    </div>
                    <div className="divide-y divide-gray-50 pt-1">
                      {defaultSuggestions.map((item, idx) => (
                        <Link
                          key={idx}
                          href={item.link}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center justify-between p-2 rounded-xl hover:bg-[#f0fdfa] transition group"
                        >
                          <span className="font-semibold text-gray-900 group-hover:text-[#2f7b62]">
                            {item.title}
                          </span>
                          <span className="text-[10px] bg-gray-100 text-gray-500 group-hover:bg-emerald-100 group-hover:text-emerald-800 font-medium px-2 py-0.5 rounded-md">
                            {item.type}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-gray-200 bg-white px-4 py-5 space-y-3 shadow-xl max-w-[100vw] overflow-x-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* User Bar in Mobile Drawer */}
          {userProfile ? (
            <div className="p-3 bg-gray-50 rounded-xl space-y-1">
              <div className="font-bold text-xs text-gray-900">{userProfile.full_name || userProfile.email}</div>
              <div className="text-[10px] text-gray-500">{userProfile.email}</div>
              {roleMeta && (
                <div className="mt-1">
                  <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-md border ${roleMeta.badgeColor}`}>
                    {roleMeta.label}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pb-2 border-b border-gray-100">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-800 font-bold text-xs border border-gray-200"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center rounded-xl bg-[#2f7b62] text-white font-bold text-xs"
              >
                Create Account
              </Link>
            </div>
          )}

          {/* Clean Nav Links in Mobile Drawer */}
          <div className="space-y-1 py-1">
            <Link
              href="/treatments"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Treatments
            </Link>
            <Link
              href="/hospitals"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Hospitals
            </Link>
            <Link
              href="/doctors"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Specialists
            </Link>
            <Link
              href="/cost-comparison"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Cost Comparison
            </Link>
            <Link
              href="/book-flights"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Flights & Recovery Stays
            </Link>
            <Link
              href="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              <span>Compare Shortlist</span>
              {compareCount > 0 && (
                <span className="bg-[#2f7b62] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {compareCount}
                </span>
              )}
            </Link>
            {roleMeta && (
              <Link
                href={roleMeta.homeLink}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#2f7b62] hover:bg-[#f0fdfa]"
              >
                {roleMeta.label} Dashboard
              </Link>
            )}
            <Link
              href="/portal/visa"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-gray-800 hover:bg-[#f0fdfa]"
            >
              Medical Visa & Trip Guide
            </Link>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('open_quote_modal', { detail: {} }));
                }
              }}
              className="w-full bg-[#2f7b62] hover:bg-[#266450] text-white py-2.5 rounded-xl text-xs font-bold text-center shadow cursor-pointer"
            >
              Request Free Treatment Quote
            </button>

            {userProfile && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Universal QuoteModal is mounted globally in RootLayout and responds to open_quote_modal */}
    </div>
  );
}
