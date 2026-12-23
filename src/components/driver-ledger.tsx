"use client";

import {FeedbackMessage} from "@/components/feedback";
import {useState, type ReactNode} from "react";
import {CareCalendar} from "./care-calendar";
import {useRouter} from "next/navigation";
import {useLanguage} from "@/context/language-context";

export type Shift = {id:string; name:string; start:string; end:string; state:"offered"|"accepted"; busy:boolean};
type Fee = {id:string; name:string; slot:string; amount:number; reference:string|null; state:"assigned"|"due"|"reported"|"received"|"disputed"};
export type Ledger = {shifts:Shift[]; fees:Fee[]};
const labels = {
  offer:"Offer shift", accept:"Confirm acceptance", cancel_shift:"Cancel shift",
  report:"Record external payment", receipt:"Confirm receipt", dispute:"Dispute payment",
};
const states = {
  assigned:"Assigned", due:"Payment due", reported:"Awaiting receipt", received:"Receipt confirmed", disputed:"disputed",
  offered:"Shift offered", accepted:"Accepted",
};
export function tripDate(iso:string, language:string){
  return new Intl.DateTimeFormat(language,{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}).format(new Date(iso));
}
export function DriverTime({iso}:{iso:string}){
  const {language}=useLanguage();
  return <time dateTime={iso}>{tripDate(iso,language)} IST</time>;
}
function Command({action,shift,task,reference,children}:{
  action:keyof typeof labels; shift?:string; task?:string; reference?:string|null; children?:ReactNode;
}){
  const {t}=useLanguage();
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const label=t(labels[action]);
  return <form className="flex flex-wrap items-end gap-3" onSubmit={async e=>{
    e.preventDefault();
    if(busy||!window.confirm(label+"?")) return;
    const form=e.currentTarget;
    const fields=Object.fromEntries(new FormData(form));
    setBusy(true);
    setNotice("");
    try{
      const res=await fetch("/api/driver",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action,shift,task,reference,...fields})});
      if(!res.ok||!(await res.json()).saved)throw Error();
      form.reset();
      setNotice(t("Changes saved."));
      router.refresh();
    }catch{setNotice(t("Changes were not saved."));}
    finally{setBusy(false);}
  }}>
    {children}
    <button disabled={busy} className={action==="cancel_shift"||action==="dispute"?"editorial-button-outline":"editorial-button"}>{label}</button>
    {notice&&<FeedbackMessage role="status">{notice}</FeedbackMessage>}
  </form>;
}

export function DriverLedger({ledger,owner=false,canOffer=false}:{ledger:Ledger|null;owner?:boolean;canOffer?:boolean}){
  const {t,language}=useLanguage();
  if(!ledger)return <p role="alert">{t("Catalogue unavailable.")}</p>;
  const format=(amount:number)=>new Intl.NumberFormat(language,{style:"currency",currency:"INR"}).format(amount);
  const total=(state:Fee["state"])=>format(ledger.fees.filter(f=>f.state===state).reduce((sum,f)=>sum+Math.round(f.amount*100),0)/100);
  const panel="my-5 min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-[#475569]";
  const row="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4";
  return <>
    <section className={panel}>
      <h2 className="text-xl font-medium text-[#0B1F3A]">{t("Driver shifts")} · IST</h2>
      {owner&&canOffer&&<Command action="offer">
        <label className="min-w-0 grow">{t("Driver email")}<input className="editorial-field mt-1" required type="email" name="email"/></label>
        {["start","end"].map(field=><label key={field} className="min-w-0 grow">{t(field==="start"?"Starts":"Ends")} · IST
          <input className="editorial-field mt-1" required type="datetime-local" name={field}/>
        </label>)}
      </Command>}
      {!!ledger.shifts.length&&<CareCalendar title={t("Calendar")} entries={ledger.shifts.map(s=>({id:s.id,title:s.name,at:s.start,end:s.end,status:states[s.state]}))}/>}
      {!ledger.shifts.length&&<p>{t("No shifts")}</p>}
      {ledger.shifts.map(s=><article key={s.id} className={row}>
        <div><strong className="text-[#0B5C4C]">{s.name} · {t(states[s.state])}</strong>
          <p>{tripDate(s.start,language)} – {tripDate(s.end,language)}</p></div>
        <div className="flex flex-wrap gap-2">
          {!owner&&s.state==="offered"&&<Command action="accept" shift={s.id}/>}
          {!s.busy&&<Command action="cancel_shift" shift={s.id}/>}
        </div>
      </article>)}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-medium text-[#0B1F3A]">{t("Driver payouts")}</h2>
        <button className="editorial-button-outline print:hidden" onClick={()=>{
          const rows=ledger.fees.map(f=>[new Date(f.slot).toISOString(),f.state,Number(f.amount).toFixed(2)].join(","));
          const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([["Slot UTC,Status,INR",...rows].join("\r\n")],{type:"text/csv"}));a.download="driver-statement.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
        }}>CSV</button>
        <button className="editorial-button-outline print:hidden" onClick={()=>window.print()}>{t("Print")}</button>
      </div>
      <p>{t("External payments only")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(["due","reported","disputed","received"] as const).map(state=><div key={state} className="rounded-2xl bg-[#F4F5F4] p-4">
          {t(states[state])}<p className="text-xl font-medium text-[#0B5C4C]">{total(state)}</p>
        </div>)}
      </div>
      {ledger.fees.map(f=><article key={f.id} className={row}>
        <div className="min-w-0 break-words">
          <strong className="text-[#0B1F3A]">{f.name} · {format(f.amount)} · {t(states[f.state])}</strong>
          <p>{tripDate(f.slot,language)} IST</p>
          {f.reference&&<p>{t("Payment reference")} · <bdi>{f.reference}</bdi></p>}
        </div>
        {owner&&(f.state==="due"||f.state==="disputed")&&<Command action="report" task={f.id}>
          <label>{t("Payment reference")}<input name="reference" required pattern="[a-zA-Z0-9][a-zA-Z0-9._\\/\\-]{3,63}" maxLength={64} className="editorial-field mt-1"/></label>
        </Command>}
        {!owner&&f.state==="reported"&&<div className="flex flex-wrap gap-2">
          <Command action="receipt" task={f.id} reference={f.reference}/>
          <Command action="dispute" task={f.id} reference={f.reference}/>
        </div>}
      </article>)}
    </section>
  </>;
}
