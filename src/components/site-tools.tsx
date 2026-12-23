"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {useLanguage} from "@/context/language-context";
type Recent={href:string;title:string};
const safe=(v:string)=>/^\/(hospitals|doctors|specialists|treatments)\/[a-z0-9-]+$/i.test(v);
export function SiteTools(){
 const path=usePathname();
 const {t:label}=useLanguage();
 const [recent,set]=useState<Recent[]>([]);
 useEffect(()=>{
 if("serviceWorker" in navigator&&window.isSecureContext&&location.protocol==="https:"){
 navigator.serviceWorker.register("/medbridge-push.js").catch(()=>{});
 }
 },[]);
 useEffect(()=>{
 try{
 const rows:Recent[]=JSON.parse(sessionStorage.getItem("mb-browse")||"[]").filter((r:Recent)=>safe(r.href)&&typeof r.title==="string");
 if(safe(path)&&sessionStorage.getItem("mb-recent-enabled")==="yes"){
 const title=document.querySelector("h1")?.textContent?.trim()||document.title;
 sessionStorage.setItem("mb-browse",JSON.stringify([{href:path,title:title.slice(0,100)},...rows.filter(r=>r.href!==path)].slice(0,6)));
 }
 set(rows)
 }catch{set([])}
 },[path]);
 if(!/^\/(hospitals|doctors|specialists|treatments)$/.test(path))return null;
 return <details className="mx-auto my-3 w-full max-w-[1120px] px-5 text-sm print:hidden">
 <summary>{label("Recently viewed in this tab")} · {recent.length}</summary>
 {recent.map(v=><a className="block py-2 text-[#0B5C4C]" href={v.href} key={v.href}>{v.title}</a>)}
 <button className="editorial-button-outline me-2" onClick={()=>sessionStorage.setItem("mb-recent-enabled","yes")}>{label("Remember in this tab")}</button>
 <button className="partner-text-link" onClick={()=>{sessionStorage.removeItem("mb-browse");sessionStorage.removeItem("mb-recent-enabled");set([])}}>{label("Clear and stop")}</button></details>
}
