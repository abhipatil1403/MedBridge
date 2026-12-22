"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { FeedbackMessage } from "@/components/feedback";
import { TranslatedText } from "@/components/translated-text";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/workspace-link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X, LogOut, LayoutDashboard } from "@/components/ui-icons";
import { LanguageSelector } from "@/components/language-selector";
import { CurrencySelector } from "@/components/currency-selector";
import { ROLE_HOMES, canOpenWorkspace } from "@/lib/auth-navigation";
import { BrandLink } from "./brand-link";
import { bookingIdentity } from "@/lib/booking-identity";
const WORKSPACES = [
  { role: "patient", label: "Patient", href: "/patient/cases" },
  { role: "coordinator", label: "Operations", href: "/ops/cases" },
  { role: "provider_owner", label: "Provider", href: "/provider" },
  { role: "doctor", label: "Specialist", href: "/provider" },
  { role: "compliance_reviewer", label: "Compliance", href: "/compliance" },
  { role: "local_partner", label: "Ground partner", href: "/partner" },
  { role: "admin", label: "Admin", href: "/admin" },
];
const LINKS = [
  ["Treatments", "/treatments"],
  ["Hospitals", "/hospitals"],
  ["Specialists", "/doctors"],
  ["Cost Calculator", "/cost-comparison"],
  ["Visa & Travel", "/medical-visa"],
  ["Partner with us", "/partner-with-us"],
];
export function Navbar() {
  const pathname = usePathname();
  if (
    /^\/profile(?:\/|$)/.test(pathname) ||
    /^\/(workspace|ai|consultations|patient|ops|provider|compliance|partner|admin|portal)(?:\/|$)/.test(
      pathname,
    )
  )
    return null;
  return <PublicNavbar />;
}
function PublicNavbar() {
  const {t:uiLabel}=useInterfaceLanguage();
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);
  const [account, setAccount] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    // Warm a single lightweight booking check while the visitor browses.
    const bookingWarmup = window.setTimeout(() => {
      void bookingIdentity().catch(() => {});
    }, 500);
    const auth = async () => {
      try {
        const r = await fetch("/api/auth/current-user");
        const d = await r.json();
        if (active) setProfile(d.profile || null);
      } catch {
        if (active) setProfile(null);
      }
    };
    const compare = () => {
      try {
        setCount(
          JSON.parse(localStorage.getItem("medbridge_compare_items") || "[]")
            .length,
        );
      } catch {
        setCount(0);
      }
    };
    void auth();
    compare();
    window.addEventListener("medbridge_auth_changed", auth);
    window.addEventListener("medbridge_compare_updated", compare);
    window.addEventListener("storage", compare);
    return () => {
      window.clearTimeout(bookingWarmup);
      active = false;
      window.removeEventListener("medbridge_auth_changed", auth);
      window.removeEventListener("medbridge_compare_updated", compare);
      window.removeEventListener("storage", compare);
    };
  }, [pathname]);
  useEffect(() => {
    setAccount(false);
    setMobile(false);
  }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setAccount(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccount(false);
        setMobile(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", key);
    };
  }, []);
  const workspace =
    WORKSPACES.find(
      (w) =>
        w.role ===
        (profile?.role === "case_manager" ? "coordinator" : profile?.role),
    ) || WORKSPACES[0];
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-[#FAFAF9]/90 backdrop-blur-md">
      <div className="public-navbar-inner container-custom flex h-14 items-center justify-between gap-2 sm:gap-3">
        <BrandLink />
        <nav
          aria-label={uiLabel("Main navigation")}
          className="public-navbar-links hidden min-w-0 items-center gap-3 lg:flex"
        >
          {LINKS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname.startsWith(href) ? "page" : undefined}
              className={
                "text-sm transition hover:text-[#0B5C4C] " +
                (pathname.startsWith(href)
                  ? "font-medium text-[#0B5C4C]"
                  : "text-slate-600")
              }
            >
              {label === "Cost Calculator" ||
              label === "Visa & Travel" ||
              label === "Partner with us" ? (
                <>
                  <span className="public-nav-full">
                    <TranslatedText text={label} />
                  </span>
                  <span className="public-nav-short">
                    <TranslatedText
                      text={
                        label === "Cost Calculator"
                          ? "Costs"
                          : label === "Partner with us"
                            ? "Partners"
                            : "Visa"
                      }
                    />
                  </span>
                </>
              ) : (
                <TranslatedText text={label || ""} />
              )}
            </Link>
          ))}
        </nav>
        <div className="public-navbar-actions flex items-center gap-1.5 sm:gap-3">
          <LanguageSelector />
          <CurrencySelector />
          <button
            onClick={() =>
              window.dispatchEvent(new Event("open_compare_modal"))
            }
            className="header-text-action hidden whitespace-nowrap text-sm font-medium sm:block"
          >
            <TranslatedText text={"Compare ("} />
            {count})
          </button>
          {profile && (
            <Link
              href={ROLE_HOMES[profile.role] || "/profile"}
              aria-label="Dashboard"
              aria-current={
                pathname === ROLE_HOMES[profile.role] ? "page" : undefined
              }
              className="header-control public-navbar-dashboard"
            >
              <LayoutDashboard
                strokeWidth={1.35}
                className="h-4 w-4 sm:hidden"
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                <TranslatedText text={"Dashboard"} />
              </span>
            </Link>
          )}
          <div ref={ref} className="relative">
            <button
              onClick={() => setAccount(!account)}
              aria-expanded={account}
              aria-controls="workspace-menu"
              className="header-control"
              aria-label={uiLabel("Account menu")}
            >
              <span className="max-w-[52px] truncate sm:max-w-none">
                <TranslatedText text={profile ? workspace.label : "Account"} />
              </span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
            {account && (
              <div
                id="workspace-menu"
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm"
              >
                {profile ? (
                  <div className="mb-2 border-b border-slate-200/70 px-3 pb-3">
                    <p className="text-sm font-medium text-[#0B1F3A]">
                      {profile.full_name}
                    </p>
                    <Link
                      href="/profile"
                      className="mt-1 inline-block text-sm text-slate-500 transition hover:text-[#0B5C4C]"
                    >
                      <TranslatedText text={"Account settings"} />
                    </Link>
                  </div>
                ) : (
                  <div className="mb-2 flex gap-4 border-b border-slate-200/70 px-3 pb-3 text-sm">
                    <Link href="/login" className="font-medium text-[#0B5C4C]">
                      <TranslatedText text={"Sign in"} />
                    </Link>
                    <Link
                      href="/signup"
                      className="text-slate-600 transition hover:text-[#0B5C4C]"
                    >
                      <TranslatedText text={"Create account"} />
                    </Link>
                  </div>
                )}
                <p className="px-3 py-2 text-xs text-slate-400">
                  <TranslatedText text={"Workspaces"} />
                </p>
                {WORKSPACES.filter(
                  (w) => !profile || canOpenWorkspace(profile.role, w.href),
                ).map((w) => (
                  <Link
                    key={w.role}
                    href={w.href}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-[#0B5C4C]"
                  >
                    <TranslatedText text={w.label || ""} />
                  </Link>
                ))}
                {profile && (
                  <button
                    disabled={signingOut}
                    onClick={async () => {
                      if (signingOut) return;
                      setSigningOut(true);
                      setError("");
                      try {
                        const r = await fetch("/api/auth/logout", {
                          method: "POST",
                        });
                        if (!r.ok) throw new Error("Sign out failed");
                        setProfile(null);
                        setAccount(false);
                        window.dispatchEvent(
                          new Event("medbridge_auth_changed"),
                        );
                        window.location.replace("/login");
                      } catch (e) {
                        setError(
                          e instanceof Error ? e.message : "Sign out failed",
                        );
                        setSigningOut(false);
                      }
                    }}
                    className="mt-2 flex w-full items-center gap-2 border-t border-slate-200/70 px-3 pt-3 text-sm text-slate-500 transition hover:text-[#0B5C4C]"
                  >
                    <LogOut strokeWidth={1.35} className="h-4 w-4" />
                    {signingOut ? uiLabel("Signing out…") : uiLabel("Sign out")}
                  </button>
                )}
                {error && (
                  <FeedbackMessage
                    role="alert"
                    className="p-3 text-sm text-red-700"
                  >
                    {error}
                  </FeedbackMessage>
                )}
              </div>
            )}
          </div>
          <button
            onClick={() => setMobile(!mobile)}
            aria-label={mobile ? "Close navigation" : "Open navigation"}
            aria-expanded={mobile}
            className="lg:hidden"
          >
            {mobile ? (
              <X strokeWidth={1.35} className="h-5 w-5" />
            ) : (
              <Menu strokeWidth={1.35} className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      {mobile && (
        <nav
          aria-label={uiLabel("Mobile navigation")}
          className="container-custom grid gap-1 border-t border-slate-200/70 py-4 lg:hidden"
        >
          {LINKS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="py-2 text-base text-slate-600 transition hover:text-[#0B5C4C]"
            >
              <TranslatedText text={label || ""} />
            </Link>
          ))}
          <button
            onClick={() => {
              setMobile(false);
              window.dispatchEvent(new Event("open_compare_modal"));
            }}
            className="py-2 text-left text-base text-[#0B5C4C] sm:hidden"
          >
            <TranslatedText text={"Compare ("} />
            {count})
          </button>
          {profile && (
            <Link
              href={ROLE_HOMES[profile.role] || "/profile"}
              className="py-2 text-base font-medium text-[#0B5C4C]"
            >
              <TranslatedText text={"Dashboard"} />
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
