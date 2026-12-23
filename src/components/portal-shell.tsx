"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { FeedbackMessage } from "@/components/feedback";
import { TranslatedText } from "@/components/translated-text";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import Link from "@/components/workspace-link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X, LogOut, UserCircle, ChevronLeft, PanelLeftClose, PanelLeftOpen } from "@/components/ui-icons";
import { workspaceNavIcon } from "./workspace-nav-icons";
import {useLanguage} from "@/context/language-context";
import {Search as SearchIcon} from "@/components/ui-icons";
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
import { NAV, sharedDestinations, type PortalRole } from "@/lib/portal-destinations";
export type { PortalRole } from "@/lib/portal-destinations";
const sidebarPositions = new Map<string, number>();
const sidebarCollapsed = new Map<string, boolean>();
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
  const {t:uiLabel}=useInterfaceLanguage();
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
        items: [{ label: "Appointments", href: "/provider" }],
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
  const privacy=useRef<HTMLDialogElement>(null);
  const [offline,disconnect]=useState(false);
  useEffect(()=>{
    const update=()=>disconnect(!navigator.onLine);
    update();
    window.addEventListener("online",update);
    window.addEventListener("offline",update);
    return ()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update)};
  },[]);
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
    <nav aria-label={uiLabel("Workspace navigation")} className="workspace-nav">
      {[...config.items, ...sharedDestinations(role, pathname)].map((item) => {
        const Icon = workspaceNavIcon(item.label);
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
            <Icon size={18} />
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
            aria-label={uiLabel("Open workspace navigation")}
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
          <WorkspaceSearch items={[...config.items,...sharedDestinations(role,pathname)]}/>
          <LanguageSelector />
          <CurrencySelector />
          <button className="rounded-full border px-2 py-1 text-xs" onClick={()=>privacy.current?.showModal()}>{uiLabel("Hide")}</button>
          <dialog ref={privacy} className="m-auto rounded-2xl p-6 backdrop:bg-[#0B1F3A]"><button className="editorial-button" onClick={()=>privacy.current?.close()}>{uiLabel("Show workspace")}</button></dialog>
          <NotificationBell />
          <div className="relative">
            <button
              className="workspace-avatar"
              aria-label={uiLabel("Account menu")}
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
                  aria-label={uiLabel("Close account menu")}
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
                    {signingOut ? uiLabel("Signing out…") : uiLabel("Sign out")}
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
              aria-label={uiLabel("Close navigation")}
              onClick={() => setMobile(false)}
            />
          </div>
        )}
        <main className="workspace-main">
          <details className="mb-3 text-sm text-[#475569] print:hidden">
            <summary className="text-[#0B5C4C]">{uiLabel("Workspace guide")}</summary>
            <p className="my-2">{uiLabel("Choose a destination below. Use Ctrl + K to find and pin tools or change display settings.")}</p>
            <div className="flex flex-wrap gap-2">{config.items.slice(0,5).map((item,i)=><Link className="editorial-button-outline" key={item.href} href={item.href}>{i+1} · {uiLabel(item.label)}</Link>)}</div>
          </details>
          {offline&&<p role="status" className="rounded-xl bg-amber-50 p-3">{uiLabel("Offline. Reconnect before saving.")}</p>}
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

function WorkspaceSearch({items}:{items:{label:string;href:string}[]}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState("");
  const [pins,pin]=useState<string[]>([]);
  const [previous,undo]=useState<string[]>();
  const [large,enlarge]=useState(false),[contrast,boost]=useState(false);
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("mb-ui")||"{}");
      if(Array.isArray(saved.pins))pin(saved.pins.filter((v:unknown)=>typeof v==="string"));
      enlarge(!!saved.large);boost(!!saved.contrast);
    }catch{}
  },[]);
  useEffect(()=>{
    const root=document.documentElement;
    root.classList.toggle("mb-large",large);root.classList.toggle("mb-contrast",contrast);
    return ()=>{root.classList.remove("mb-large","mb-contrast")};
  },[large,contrast]);
  function save(list:string[],size:boolean,high:boolean){
    pin(list);enlarge(size);boost(high);
    try{localStorage.setItem("mb-ui",JSON.stringify({pins:list,large:size,contrast:high}))}catch{}
  }
  const {t}=useLanguage();
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!document.querySelector("dialog[open]")){
        e.preventDefault();
        dialog.current?.showModal();
      }
    }
    document.addEventListener("keydown",shortcut);
    return ()=>document.removeEventListener("keydown",shortcut);
  },[]);
  const results=items.filter(i=>(t(i.label)+" "+i.label).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>Number(pins.includes(b.href))-Number(pins.includes(a.href)));
  return <>
    <button type="button" className="rounded-full p-2 text-[#0B5C4C] hover:bg-[#F4F5F4]" aria-label={t("Search")} title={t("Search")+" (Ctrl+K)"} onClick={()=>dialog.current?.showModal()}><SearchIcon size={17}/></button>
    <dialog ref={dialog} aria-label={t("Search")} onClose={()=>setQuery("")} className="m-auto max-h-[75dvh] w-[min(28rem,92vw)] rounded-3xl bg-white p-5 text-[#0B1F3A] shadow-xl backdrop:bg-slate-900/25">
      <div className="flex items-center gap-3">
        <input autoFocus type="search" className="editorial-field min-w-0 flex-1" placeholder={t("Search")} aria-label={t("Search")} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)dialog.current?.querySelector("a")?.click()}}/>
        <button type="button" onClick={()=>dialog.current?.close()}>{t("Close")}</button>
      </div>
      <div className="mt-3 grid gap-1">
        {!results.length&&<span role="status">{t("Search")} · 0</span>}
        <div className="flex flex-wrap gap-3 border-b pb-3 text-sm">
          <label><input type="checkbox" checked={large} onChange={e=>save(pins,e.target.checked,contrast)}/> {t(String("Large text"))}</label>
          <label><input type="checkbox" checked={contrast} onChange={e=>save(pins,large,e.target.checked)}/> {t(String("High contrast"))}</label>
          {previous&&<button onClick={()=>{save(previous,large,contrast);undo(undefined)}}>{t(String("Undo"))}</button>}
        </div>
        {results.map(i=><div className="flex items-center justify-between" key={i.href}><Link href={i.href} onClick={()=>dialog.current?.close()} className="rounded-xl p-3 first:bg-[#eff7f3] hover:bg-[#F4F5F4]">{t(i.label)}</Link><button className="partner-text-link text-xs" onClick={()=>{undo(pins);save(pins.includes(i.href)?pins.filter(v=>v!==i.href):[i.href,...pins],large,contrast)}}>{t(pins.includes(i.href)?"Unpin":"Pin")}</button></div>)}
      </div>
    </dialog>
  </>;
}
