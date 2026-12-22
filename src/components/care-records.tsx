"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useState} from "react";
import {CareCalendar} from "./care-calendar";
import {dateKeyInZone} from "@/lib/calendar-grid";
import {useLanguage} from "@/context/language-context";

type Row={id:string;action:string;day:string;cents:number;detail:string};
type Statement={base:number|null;writable:boolean;rows:Row[]};
const usd=(v:number)=>"USD "+(v/100).toFixed(2);
const labels:Record<string,string>={deposit:"Deposit due",instalment:"Instalment due",payment:"External payment",refund:"External refund",increase:"Additional charge",credit:"Bill reduction",attended:"Attended",missed:"Missed",excused:"Excused"};

export function CareRecords({scope,source,label}:{scope:"billing"|"rehab";source:string;label:string}){
  const {t:uiLabel}=useInterfaceLanguage();
 const {t}=useLanguage();
 const billing=scope==="billing";
 const [data,setData]=useState<Statement|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const today=dateKeyInZone(new Date(),"Asia/Kolkata");
 async function request(fields:Record<string,unknown>){
   const res=await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"record",scope,source,...fields})});
   const result=await res.json();
   if(!res.ok||!result.ok)throw Error(result.error||"Request failed");
   return result.data;
 }
 async function refresh(form?:HTMLFormElement){
   if(busy)return;
   const input=form?Object.fromEntries(new FormData(form)):null;
   if(input&&!window.confirm([label,labels[String(input.action)],input.day,input.amount?"USD "+input.amount:"",input.detail].filter(Boolean).join("\n")))return;
   setBusy(true);setError("");
   let saved=false;
   try{
     if(input){await request(input);saved=true;form?.reset();}
     setData(await request({action:"list"}));
   }catch(e){setData(null);setError(saved?"Saved. Reload the statement before continuing.":e instanceof Error?e.message:"Try again");}
   finally{setBusy(false);}
 }
 const rows=data?.rows||[];
 const sum=(kind:string)=>rows.reduce((n,r)=>n+(r.action===kind?r.cents:0),0);
 const billed=(data?.base??0)+sum("increase")-sum("credit");
 const paid=sum("payment")-sum("refund");
 const due=rows.filter(r=>["deposit","instalment"].includes(r.action)&&r.day<=today).reduce((n,r)=>n+r.cents,0);
 return <details className="my-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm" onToggle={e=>{if(e.currentTarget.open)void refresh()}}>
   <summary className="cursor-pointer font-medium text-[#0B5C4C]">{t(billing?"Payment schedule and statement":"Session attendance")}</summary>
   {busy&&<p role="status"><UiCopy value="Loading…"/></p>}
   {error&&<p role="alert"><FeedbackMessage role="alert">{error}</FeedbackMessage> <button className="underline" onClick={()=>refresh()}>Retry</button></p>}
   {data&&<div className="mt-4 space-y-3">
     <h3 className="font-medium">{label}</h3>
     {billing?<><p><UiCopy value="External transactions only. This statement does not transfer funds or amend the accepted quote."/></p>
       <div className="grid gap-2 rounded-xl bg-[#F4F5F4] p-4 sm:grid-cols-2">
         <span><UiCopy value="Adjusted bill ·"/> {usd(billed)}</span><span><UiCopy value="Net paid ·"/> {usd(paid)}</span>
         <span><UiCopy value="Scheduled and unpaid to date ·"/> {usd(Math.max(0,Math.min(due,billed)-paid))}</span>
         <strong>{paid>billed?uiLabel("Credit"):uiLabel("Remaining")} · {usd(Math.abs(billed-paid))}</strong>
       </div>
       {sum("deposit")+sum("instalment")>billed&&<p role="status"><UiCopy value="Schedule exceeds revised bill. Confirm revised dates with the hospital."/></p>}
     </>:<p><UiCopy value="Attended ·"/> {rows.filter(r=>r.action==="attended").length} / {rows.length} <UiCopy value="recorded sessions"/></p>}
     {rows.length>0&&<CareCalendar title={billing?"Statement":"Attendance"} entries={rows.map(r=>({id:r.id,at:r.day,title:t(labels[r.action])+(billing?" · "+usd(r.cents):""),status:r.detail}))}/>}
     {!rows.length&&<p><UiCopy value="No entries yet."/></p>}
     {data.writable&&<form className="grid gap-3 print:hidden sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void refresh(e.currentTarget)}}>
       <label><UiCopy value="Entry"/><select className="editorial-field" name="action">{(billing?Object.keys(labels).slice(0,6):["attended","missed","excused"]).map(k=><option key={k} value={k}>{t(labels[k])}</option>)}</select></label>
       <label><UiCopy value="Date · IST"/><input className="editorial-field" type="date" defaultValue={today} max={billing?undefined:today} required name="day"/></label>
       {billing&&<label>USD<input type="number" required min="0.01" max="99999999.99" step="0.01" className="editorial-field" name="amount"/></label>}
       <label>{billing?uiLabel("Unique reference and reason"):uiLabel("Session note visible to patient")}<input required maxLength={160} className="editorial-field" name="detail"/></label>
       <button disabled={busy} className="editorial-button">{t("Save")}</button>
     </form>}
     <PrintRecord title={label} lines={[...(billing?["Adjusted bill "+usd(billed),"Net paid "+usd(paid),"Balance "+usd(billed-paid),"External transactions recorded by the hospital."]:[]),...rows.map(r=>[r.day,labels[r.action],billing?usd(r.cents):"",r.detail].join(" · "))]}/>
   </div>}
 </details>;
}

export function PrintRecord({title,lines}:{title:string;lines:string[]}){
 const {t}=useLanguage();
 function print(){
   const frame=document.createElement("iframe");
   frame.style.cssText="position:fixed;width:1px;height:1px;bottom:0;border:0";
   document.body.appendChild(frame);
   const doc=frame.contentDocument!;
   doc.title="MedBridge India";
   const header=doc.createElement("h2");
   header.textContent=title;
   doc.body.append(header);
   doc.body.style.cssText="font:15px/1.6 sans-serif;color:#0B1F3A;overflow-wrap:anywhere";
   for(const line of lines){
     const p=doc.createElement("p");
     p.style.whiteSpace="pre-wrap";
     p.textContent=line;
     doc.body.append(p);
   }
   frame.contentWindow!.onafterprint=()=>frame.remove();
   setTimeout(()=>frame.remove(),120000);
   frame.contentWindow!.print();
 }
 return <button className="editorial-button-outline print:hidden" type="button" onClick={print}>{t("Print")}</button>;
}
