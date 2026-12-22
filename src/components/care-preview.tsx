"use client";
import {useState,useEffect} from "react";
import {useRouter} from "next/navigation";
import Link from "@/components/workspace-link";
import {useLanguage} from "@/context/language-context";
import {changes,coverage,pending} from "@/lib/care-preview";
import type {TimelineActivity,JourneyMilestone,DocumentCheckItem} from "@/lib/journey-intelligence";
import type {Offer} from "@/lib/journey-planning";

export function LiveReview(){
 const {t}=useLanguage(),router=useRouter();
 const [live,set]=useState(false);
 useEffect(()=>{
 if(!live)return;
 const id=setInterval(()=>{
 if(document.visibilityState==="visible"&&!document.querySelector('dialog[open],[role="dialog"]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable]'))router.refresh();
 },120000);
 return ()=>clearInterval(id);
 },[live,router]);
 return <label className="inline-flex items-center gap-2 text-sm text-[#475569] print:hidden"><input type="checkbox" checked={live} onChange={e=>set(e.target.checked)}/>{t("Refresh every two minutes")}</label>
}

export function CarePreview({items,steps,docs,offers,reference,procedure,today,caseId}:{items:TimelineActivity[];steps:JourneyMilestone[];docs:DocumentCheckItem[];offers:(Offer&{status:string})[];reference:string;procedure:string;today:string;caseId:string}){
 const {t}=useLanguage();
 const [anchor,setAnchor]=useState(procedure.slice(0,10)),[date,setDate]=useState("");
 const active=items.filter(i=>i.kind==="recovery"?i.status==="pending":pending(i.status)).sort((a,b)=>(a.at||"z").localeCompare(b.at||"z"));
 const impacted=changes(items,anchor,date);
 const outside=active.filter(i=>!impacted.some(change=>change.id===i.id));
 const matrix=coverage(offers);
 const accepted=offers.filter(o=>o.status==="accepted");
 const recovery=items.filter(i=>i.kind==="recovery");
 const links:Record<string,string>={case:"/patient/cases/"+caseId,docs:"/patient/cases/"+caseId,quotes:"/patient/cases/"+caseId+"?tab=quotes",accept:"/patient/cases/"+caseId+"?tab=quotes",followup:"/workspace/desk"};
 return <section className="care-preview rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">{t("Your priorities")}</h2><LiveReview/></div>
 <div className="grid gap-2 sm:grid-cols-3">{active.slice(0,3).map(i=><Link className="rounded-xl bg-[#eff7f3] p-3 hover:underline" key={i.id} href={i.href}><strong>{t(i.title)}</strong><p>{i.at?.slice(0,10)||t("Pending")} · {t(i.status)}</p></Link>)}</div>
 {!active.length&&<p>{t("No outstanding activities on this timeline.")}</p>}
 <details><summary>{t("Care journey")}</summary><ol className="grid gap-2 sm:grid-cols-3">{steps.map((m,i)=><li key={m.id}><Link className="block rounded-xl border p-3 hover:underline" href={links[m.id]||"#hospital-events"}>{i+1}. {t(m.label)}<p className="text-[#0B5C4C]">{t(m.done?"Completed":"Pending")}</p></Link></li>)}</ol></details>
 <details><summary>{t("Travel documents")} · {docs.filter(d=>d.found).length}/{docs.length}</summary>
 <p>{t("Uploads only. Confirm travel requirements separately.")}</p>
 {docs.map(d=><Link className="block py-1 hover:underline" href={links.docs} key={d.id}>{t(d.label)} · {t(d.found?"Uploaded":"Review")}</Link>)}
 <Link className="partner-text-link" href="/medical-visa">{t("Visa checklist")}</Link></details>
 <details><summary>{t("Preview a date change")}</summary>
 <p>{t("Check arrangements from two days before to 30 days after the original date. These suggestions do not change bookings.")}</p>
 <div className="grid gap-3 sm:grid-cols-2">{[anchor,date].map((v,i)=><label key={i}>{t(i?"Proposed date":"Original date")}<input className="editorial-field" type="date" min={i?today:undefined} value={v} onChange={e=>(i?setDate:setAnchor)(e.target.value)}/></label>)}</div>
 {anchor&&date&&date>=today&&<>{!impacted.length&&<p>{t("No matching changes.")}</p>}{impacted.map(i=><Link key={i.id} href={i.href} className="block border-b py-3 hover:underline">{t(i.title)} · {i.at?.slice(0,10)} → {i.proposed} {i.overlap&&t("Another activity is scheduled that day")}</Link>)}{outside.length>0&&<details><summary>{t("Other")} · {outside.length}</summary>{outside.map(i=><Link key={i.id} href={i.href} className="block py-2 hover:underline">{t(i.title)} · {i.at?.slice(0,10)||t("Pending")}</Link>)}</details>}<Link className="editorial-button-outline" href="/workspace/inbox">{t("New request")}</Link></>}
 </details>
 {offers.length>0&&<details><summary>{t("Compare quote coverage")}</summary>
 {!matrix.length?<p>{t("No itemised terms supplied.")}</p>:<div className="overflow-x-auto"><table className="w-full text-start"><thead><tr><th>{t("Item")}</th>{offers.map(o=><th key={o.id}>{o.hospital?.name} · USD {o.total_amount_usd??"—"}</th>)}</tr></thead>
 <tbody>{matrix.map(r=><tr key={r.term}><th>{t(r.term)}</th>{r.values.map((v,i)=><td key={i} className={v==="Included"?"text-emerald-800":"bg-amber-50"}>{t(v)}</td>)}</tr>)}</tbody></table></div>}
 <Link href={links.case+"?tab=messages"} className="partner-text-link">{t("Ask about missing items")}</Link></details>}
 <details><summary>{t("Recovery")} · {recovery.length}</summary>{recovery.map(i=><p key={i.id}>{i.at?.slice(0,10)} · {t(i.title)} · {t(i.status)}</p>)}<Link className="partner-text-link" href="/workspace/desk">{t("Recovery check-ins")}</Link></details>
 <details className="passport"><summary>{t("Care passport")}</summary>
 <h3>{reference} · {today}</h3>{accepted.map(o=><p key={o.id}>{o.hospital?.name} · {o.hospital?.city}</p>)}
 {procedure&&<p>{t("Hospital procedure")} · {procedure}</p>}
 {active.map(i=><p key={i.id}>{i.at||"—"} · {t(i.title)} · {t(i.status)}</p>)}
 <button className="editorial-button-outline print:hidden" onClick={()=>{document.body.classList.add("passport-print");try{window.print()}finally{document.body.classList.remove("passport-print")}}}>{t("Print")}</button>
 </details></section>
}
