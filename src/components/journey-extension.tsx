"use client";
import {useState} from "react";
import {useLanguage} from "@/context/language-context";
import {coordinate} from "@/lib/coordination-client";
import {notify} from "./feedback";
import {tripCost,readiness} from "@/lib/workspace-extensions";
import type {TimelineActivity} from "@/lib/journey-intelligence";
const panel="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-[#475569]";
const btn="editorial-button-outline",link="partner-text-link",input="editorial-field";
type Fields=Record<string,string>;
function useRecord(op:string,id?:string,hospital?:string){
 const [data,set]=useState<any>(),[busy,lock]=useState(false),[fields,edit]=useState<Fields>({});
 async function run(value?:unknown){
 if(busy)return;
 lock(true);
 try{
 const row=await coordinate(op,{id,hospital,version:data?.version,value});
 set(row);edit(row.value||{});if(value!==undefined)notify("Changes saved.","success");
 }catch{notify("Check access and refresh before retrying.","error")}finally{lock(false)}
 }
 return {data,busy,fields,edit,run};
}
export function SavedFields({template,apply}:{template?:Fields;apply:(v:Fields)=>void}){
 const {t:label}=useLanguage();
 const {data,busy,fields,edit,run}=useRecord(template?"template":"preferences");
 return <details className={panel} onToggle={e=>{if(e.currentTarget.open&&!data)void run()}}>
 <summary>{label(template?"Reusable quote template":"My assistant preferences")}</summary>
 {data&&!template&&<div className="grid gap-3 sm:grid-cols-2">{["city","budget","stay","language"].map(k=><label key={k} className="capitalize">{label(k)}<input maxLength={60} className={input} value={fields[k]||""} onChange={e=>edit({...fields,[k]:e.target.value})}/></label>)}</div>}
 {template&&<p>{label("Save only reusable terms. Remove patient details before saving.")}</p>}
 <div className="flex flex-wrap gap-3">
 {data&&<button type="button" disabled={busy} className={btn} onClick={()=>{if(confirm(label("Replace saved values?")))void run(template||fields)}}>{label("Save")}</button>}
 {data?.value&&<><button type="button" className={link} onClick={()=>{if(confirm(label("Load saved values?")))apply(data.value)}}>{label("Use saved values")}</button>
 <button type="button" className={link} disabled={busy} onClick={()=>{if(confirm(label("Delete saved values?")))void run(null)}}>{label("Delete")}</button></>}
 <button type="button" className={link} disabled={busy} onClick={()=>run()}>{label("Refresh")}</button></div></details>
}
export function Handover({id,hospital,owner}:{id:string;hospital:string;owner:boolean}){
 const {t:label}=useLanguage();
 const {run,data,busy}=useRecord("handover",id,hospital);
 const [tasks,update]=useState<string[]>();
 const checked:string[]=tasks||data?.tasks||[];
 return <details className={panel} onToggle={e=>{if(e.currentTarget.open&&!data)void run()}}>
 <summary>{label("Discharge checklist")}</summary>
 {data&&(owner||data.version)?<>
 <p>{label("Coordination checklist only. Your hospital confirms discharge.")}</p>
 {["documents","billing","prescriptions","transport","follow-up"].map(k=><label className="block capitalize" key={k}><input disabled={!owner||busy} type="checkbox" checked={checked.includes(k)} onChange={e=>update(e.target.checked?[...checked,k]:checked.filter(v=>v!==k))}/> {label(k)}</label>)}
 {data.ack&&<p>{label("Received")} · {new Date(data.ack).toLocaleString()}</p>}
 {(owner||!data.ack)&&<button className={btn} disabled={busy} onClick={()=>{if(confirm(label(owner?"Share checklist with patient?":"Confirm receipt?")))void run(owner?checked:true).then(()=>update(undefined))}}>{label(owner?"Share update":"Acknowledge receipt")}</button>}
 </>:data&&<p>{label("Waiting for hospital update")}</p>}
 <button disabled={busy} className={link} onClick={()=>{update(undefined);void run()}}>{label("Refresh")}</button></details>
}
type Row={title:string;at:string|null;status:string;href:string};
export function TripPlanner({id,today,events,history,offers}:{id:string;today:string;events:TimelineActivity[];history:Row[];offers:{name:string;amount:number}[]}){
 const {t:label}=useLanguage();
 const {fields,edit,run,busy,data}=useRecord("travel",id);
 const [amounts,set]=useState([0,0,1,1,0,0,1]),[filter,show]=useState(""),[picked,pick]=useState<string[]>([]),[delay,shift]=useState(0);
 const ready=readiness(fields,today);
 const cost=tripCost(amounts[0],amounts[1],amounts[2],amounts[3],amounts[4],amounts[5],amounts[6]);
 const all=[...events,...history].sort((a,b)=>(a.at||"z").localeCompare(b.at||"z"));
 function wallet(){
 if(!confirm(label("Download selected details as unencrypted text? Keep the file private.")))return;
 const blob=new Blob([all.filter((_,i)=>picked.includes(String(i))).map(r=>[r.at,r.title,r.status].join(" · ")).join("\n")],{type:"text/plain"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="itinerary.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 return <section className={panel}><h2 className="text-xl font-medium text-[#0B1F3A]">{label("My travel plan")}</h2>
 <details onToggle={e=>{if(e.currentTarget.open&&!data)void run()}}><summary>{label("Travel readiness and expiry dates")}</summary>
 {data&&<div className="my-4 space-y-3"><progress className="w-full accent-[#0B5C4C]" max={100} value={ready.percent}/> {ready.percent}% · {label("Personal checklist only")}
 <div className="grid gap-3 sm:grid-cols-2">{["departure","return","passport","visa","insurance"].map(k=><label key={k} className="capitalize">{label(k)} {ready.issues.some(i=>i.key===k)&&label("expiry")}<input type="date" className={input} value={fields[k]||""} onChange={e=>edit({...fields,[k]:e.target.value})}/>{label(ready.issues.find(i=>i.key===k)?.status||"")}</label>)}</div>
 {["hotel","pickup"].map(k=><label key={k} className="me-4"><input type="checkbox" checked={fields[k]==="yes"} onChange={e=>edit({...fields,[k]:e.target.checked?"yes":"no"})}/> {label(k)} · {label("Arranged")}</label>)}
 <div className="flex flex-wrap gap-3"><button disabled={busy} className={btn} onClick={()=>run(fields)}>{label("Save")}</button><button className={link} disabled={busy} onClick={()=>{if(confirm(label("Clear saved dates?")))void run(null)}}>{label("Delete")}</button></div></div>}
 <button className={link} disabled={busy} onClick={()=>run()}>{label("Refresh")}</button></details>
 <details className="border-t pt-3"><summary>{label("Compare travel costs")} · USD</summary>
 <div className="flex flex-wrap gap-3 py-3">{offers.map((q,i)=><button key={i} className={btn} onClick={()=>set([q.amount,...amounts.slice(1)])}>{q.name} · {q.amount}</button>)}</div>
 <div className="grid gap-3 sm:grid-cols-3">{["Treatment","Room per night","Nights","Rooms","All transfers","Flights per person","Travellers"].map((k,i)=><label key={k}>{label(k)}<input type="number" min={0} className={input} value={amounts[i]||""} onChange={e=>set(amounts.map((n,j)=>i===j?Math.max(0,[2,3,6].includes(i)?Math.floor(+e.target.value):+e.target.value):n))}/></label>)}</div>
 <strong className="block py-3">{label("Scenario estimate")} · USD {cost?.toFixed(2)??"—"}</strong>
 <p>{label("Blank extras count as zero. Check what the hospital already includes.")}</p></details>
 <details className="border-t pt-3"><summary>{label("Day-by-day itinerary and change preview")} · {all.length}</summary>
 <div className="my-3 grid gap-3 sm:grid-cols-2"><label>{label("Filter by day")}<input className={input} type="date" value={filter} onChange={e=>show(e.target.value)}/></label>
 <label>{label("Preview delay in days")}<input className={input} type="number" min={0} max={90} value={delay} onChange={e=>shift(Math.min(90,Math.max(0,Math.floor(+e.target.value))))}/></label></div>
 <p>{label("Select items for a private download. Preview times are suggestions only. Original dates remain in effect.")}</p>
 {all.map((r,i)=>filter&&!r.at?.startsWith(filter)?null:<div key={i} className="flex gap-3 border-b py-3">
 <input type="checkbox" aria-label={r.title} checked={picked.includes(String(i))} onChange={e=>pick(e.target.checked?[...picked,String(i)]:picked.filter(x=>x!==String(i)))}/>
 <a href={r.href} className="min-w-0 break-words"><strong className="text-[#0B5C4C]">{r.title}</strong> · {r.status}<br/>{r.at||label("Time pending")}
 {delay>0&&picked.includes(String(i))&&r.at&&Number.isFinite(Date.parse(r.at))&&<span> → {new Date(Date.parse(r.at)+delay*86400000).toISOString().slice(0,16)} UTC</span>}</a></div>)}
 <button className={btn+" mt-3"} disabled={!picked.length} onClick={wallet}>{label("Download selected itinerary")}</button></details>
 </section>
}
