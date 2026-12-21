import { ROLE_HOMES, canOpenWorkspace } from "./auth-navigation";
import { NAV, sharedDestinations, type PortalRole } from "./portal-destinations";
import { workspaceAccountHref } from "./workspace-navigation";

const publicPages = {
  "/": "Home", "/search": "Search", "/hospitals": "Hospital directory", "/conditions": "Conditions",
  "/doctors": "Doctor directory", "/treatments": "Treatments", "/compare": "Compare options",
  "/medical-visa": "Medical visa", "/cost-comparison": "Cost calculator",
  "/book-flights": "Flights and stays", "/travel-concierge": "Travel concierge",
  "/second-opinion": "Second opinion", "/video-consult": "Video consultation",
  "/recovery-packages": "Recovery packages", "/neuro-rehab": "Neurorehabilitation",
  "/about-us": "About us", "/patient-stories": "Patient stories", "/insights": "Care insights",
  "/partner-with-us": "Partner with us", "/provider-data": "Provider data",
  "/medical-disclaimer": "Medical disclaimer", "/terms-of-service": "Terms of service",
  "/privacy-policy": "Privacy policy", "/ai": "AI workspace",
};
const consultationRoles = ["patient","doctor","provider_owner","admin","coordinator","case_manager"];
export const canConsult = (role:string) => consultationRoles.includes(role);
const normalize = (s:string) => s.toLowerCase().replace(/&/g," and ")
  .replace(/[^a-z0-9]+/g," ").replace(/\b(my|the|please)\b/g," ").replace(/\s+/g," ").trim();

export function rolePages(role:string) {
  if (!Object.hasOwn(ROLE_HOMES, role)) return [];
  if (role === "driver") return [{label:"Dashboard",href:"/driver"}];
  const key = (role === "case_manager" ? "coordinator" :
    role === "family_co_decider" ? "patient" : role) as PortalRole;
  const home = ROLE_HOMES[role];
  const pages = [
    {label:"Dashboard",href:home},
    ...NAV[key].items, ...sharedDestinations(key,home),
    {label:"Account and preferences",href:workspaceAccountHref(home,role)},
  ];
  return role === "family_co_decider" ? pages.filter(p =>
    !["/profile/reports","/patient/tools/appointments","/patient/tools/visa",
      "/workspace/care-services","/workspace/inbox","/workspace/desk","/workspace/journey","/workspace/services","/workspace/intake","/workspace/caregivers","/workspace/sharing","/workspace/privacy"].includes(p.href)) : pages;
}

export function destinations(role:string) {
  return [...rolePages(role), ...Object.entries(publicPages).map(([href,label])=>({label,href}))];
}

export function allowedDestination(role:string, href:unknown): href is string {
  if (!Object.hasOwn(ROLE_HOMES,role) || typeof href !== "string" ||
      !/^\/(?!\/)/.test(href) || /[\\\s\u0000-\u001f]/.test(href)) return false;
  const path = href.split(/[?#]/)[0];
  if (path.includes("%") || path.includes("..") || !canOpenWorkspace(role,href)) return false;
  if (path==="/workspace/journey" && /^\/workspace\/journey\?case=[a-f0-9-]{36}$/i.test(href)) return role==="patient";
  if (Object.hasOwn(publicPages,path) || ["/profile","/profile/security","/profile/password"].includes(path)) return true;
  if (/^\/(hospitals?|doctors?|treatments|conditions|city|patient-stories|recovery-packages|insights)\/[\w-]+$/.test(path)) return true;
  if (/^\/consultations(\/[\w-]+)?$/.test(path)) return canConsult(role);
  if (/^\/patient\/cases\/[\w-]+$/.test(path)) return role === "patient";
  return rolePages(role).some(p=>p.href===href);
}

export function visibleCards<T extends {type:string; href?:unknown; chatSessionId?:unknown}>(role:string,cards:T[]) {
  if (!Object.hasOwn(ROLE_HOMES,role)) return [];
  return cards.filter(c => c &&
    (c.type!=="operation_form"||({patient:["assessment"],doctor:["programme","guide"],provider_owner:["bed"],local_partner:["vehicle"],admin:["invoice"]} as Record<string,string[]>)[role]?.includes((c as any).kind)) &&
    (c.type!=="task_form" || ({patient:["quote clarification","travel change","budget review","visa documents","insurance documents","pickup confirmation","booking change"],provider_owner:["admission checklist","room and department","procedure appointment","discharge instructions"],doctor:["investigation request","rehabilitation plan","specialist follow-up"]} as Record<string,string[]>)[role]?.includes((c as any).route?.kind)) &&
    (c.type!=="desk_action" || (role==="local_partner"&&(c as any).category==="branch") || (role==="patient"&&["visa","claim"].includes((c as any).category))) &&
    (c.href === undefined || allowedDestination(role,c.href)) &&
    (role==="patient" || (c.type==="document" ? !!c.chatSessionId : !["patient_action","case","create_case","handoff","quote"].includes(c.type))));
}

export const navCard = (title:string,href:string) => ({type:"navigation" as const,title,href,auto:false});
const aliases:Record<string,string> = {
  workspace:"dashboard", portal:"dashboard", "admin panel":"admin dashboard",
  "agent dashboard":"agent operations", "agents":"agent operations",
  profile:"account and preferences", settings:"account and preferences", security:"account security",
  reports:"report vault", "medical reports":"report vault", "medical documents":"report vault",
  payments:"payments and obligations", finance:"payments and obligations", "care plan":"care plan and next steps",
  support:"support and resolutions", "help desk":"support and resolutions", "next steps":"care plan and next steps",
  "flight search":"flights and stays", visa:"medical visa", "neuro rehab":"neurorehabilitation",
  doctors:"specialists", "video consult":"video consultation", "hospital details":"hospital details",
  "cost comparison":"cost calculator", "privacy":"privacy requests", "family":"family access",
  "travel support":"travel concierge", "account":"account and preferences", "partner applications":"partner applications",
  operations:"care operations", "care services":"care operations", inbox:"task inbox", "my inbox":"task inbox",
  desk:"service desk", journey:"care journey", "my journey":"care journey",
  "condition directory":"conditions", "health conditions":"conditions", diseases:"conditions",
};

export function navigationRequest(role:string, text:string, caseId?:string|null) {
  const pages = destinations(role);
  const home = ROLE_HOMES[role];
  const denied = {content:"This page isn’t available to your signed-in role. Open your dashboard to see your tools.",
    cards:home ? [navCard("My dashboard",home)] : []};
  if (!Object.hasOwn(ROLE_HOMES,role)) return denied;
  if (role==="patient" && /^show (?:me )?my (?:cases|appointments)\b/i.test(text.trim())) return;
  if (/^(what can (you|i) do|show (me )?(my )?(tools|shortcuts|menu)|help me navigate)[?.! ]*$/i.test(text.trim()))
    return {content:"These are the tools in your workspace. You can ask me to open several at once.",
      cards:rolePages(role).map(p=>navCard(p.label,p.href))};
  const command = text.trim().match(/^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:open|visit|show(?: me)?|take me to|go to|navigate to|bring me to|where (?:is|are)|access)\s+(.+)$/i);
  if (!command) return;
  const raw = command[1].replace(/[.!?]+$/,"");
  const name = normalize(raw);
  const portal = name.match(/^(admin|administrator|patient|doctor|provider|hospital|partner|compliance|ops|coordinator)(?: dashboard| portal| panel| workspace)?$/);
  if (portal) {
    const roles:Record<string,string[]> = {admin:["admin"],administrator:["admin"],patient:["patient","family_co_decider"],
      doctor:["doctor"],provider:["provider_owner","doctor"],hospital:["provider_owner"],partner:["local_partner"],
      compliance:["compliance_reviewer"],ops:["coordinator","case_manager"],coordinator:["coordinator","case_manager"]};
    return roles[portal[1]].includes(role) ? {content:"Open your dashboard below.",cards:[navCard("My dashboard",home)]} : denied;
  }
  if (/^(admin|administrator)\b/.test(name) && role!=="admin") return denied;
  const resolve = (value:string) => {
    const n = normalize(value);
    const label = aliases[n] || n;
    return pages.find(p=>normalize(p.label)===n || p.href===value) ??
      pages.find(p=>normalize(p.label)===label);
  };
  const single = resolve(raw);
  const matches = single ? [single] : raw.split(/\s+(?:and|then)\s+|,\s*/i).map(resolve);
  if (matches.every(p=>p)) {
    const auto = matches.length===1 && /^(?:please )?(?:open|go to|take me to|navigate to)\b/i.test(text.trim());
    return {content:auto ? "Opening "+matches[0]!.label+"." : "Choose a destination below.",
      cards:matches.map(p=>({...navCard(p!.label,p!.href),auto}))};
  }
  const tabs:Record<string,string> = {quotes:"quotes","case documents":"documents","case overview":"overview",
    "case appointments":"consultations","case travel":"logistics",messages:"messages",recovery:"recovery",
    "recovery check in":"recovery","case review":"review"};
  if (role==="patient" && Object.hasOwn(tabs,name)) return {
    content:caseId ? "Open this section of your selected case." : "Choose a case first, then open the relevant tab.",
    cards:[navCard(caseId ? name : "My cases",caseId ? "/patient/cases/"+caseId+"?tab="+tabs[name] : home)]};
  if (raw.startsWith("/") || Object.keys(ROLE_HOMES).some(r=>rolePages(r).some(p=>normalize(p.label)===(aliases[name]||name)))) return denied;
}
