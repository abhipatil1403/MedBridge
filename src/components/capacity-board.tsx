"use client";
import {Simulation} from "@/components/care-tools";
import {Ward} from "./followthrough";
import {MoveSlot} from "./coordination";
import {wardSummary} from "@/lib/care-preview";
import {FeedbackMessage} from "@/components/feedback";
import {useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {CareCalendar} from "./care-calendar";
import {OperationForm} from "./operation-form";
import {useLanguage} from "@/context/language-context";

type Bed={label:string;unavailable:boolean;allocation:string|null;source:string|null};
type Slot={id:string;room:string;team:string|null;starts:string;ends:string;caseId:string|null};
type Admission={id:string;label:string;stage?:string;at?:string};
function Command({op,label,unit,id,children}:{op:string;label:string;unit?:string;id?:string;children?:ReactNode}){
 const {t}=useLanguage();
 const router=useRouter();
 const [busy,setBusy]=useState(false),[note,setNote]=useState("");
 return <form className="flex flex-wrap items-end gap-3 print:hidden" onSubmit={async e=>{
   e.preventDefault();
   const form=e.currentTarget;
   if(busy||!window.confirm(t(label)+"?"))return;
   setBusy(true);setNote("");
   try{
     const res=await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"capacity",op,unit,id,...Object.fromEntries(new FormData(form))})});
     const data=await res.json();
     if(!res.ok||!data.ok)throw Error(data.error||t("Changes were not saved."));
     form.reset();setNote(t("Changes saved."));router.refresh();
   }catch(err){setNote(err instanceof Error?err.message:t("Changes were not saved."));}
   finally{setBusy(false);}
 }}>
  {children}
  <button disabled={busy} className={children?"editorial-button":"editorial-button-outline"}>{t(label)}</button>
  {note&&<FeedbackMessage role="status">{note}</FeedbackMessage>}
 </form>;
}

export function CapacityBoard({beds,slots,admissions}:{beds:Bed[];slots:Slot[];admissions:Admission[]}){
 const [room,filter]=useState("");
 const [selected,select]=useState(""),[maintenance,setMaintenance]=useState(false);
 const {t}=useLanguage();
 const bed=beds.find(b=>b.label===selected);
 const open=admissions.filter(a=>!beds.some(b=>b.source===a.id));
 const occupied=beds.filter(b=>b.allocation).length,blocked=beds.filter(b=>b.unavailable).length;
 const name=(id:string|null)=>admissions.find(a=>a.id===id)?.label||t("Maintenance");
 return <div className="space-y-5">
  <Ward beds={beds} select={select}/>
  <div className="grid gap-3 sm:grid-cols-3">{["scheduled","admitted","treatment"].map(stage=><section key={stage} className="rounded-2xl border bg-white p-4">
  <h3 className="font-medium capitalize">{t(stage)}</h3>
  {admissions.filter(a=>a.stage===stage).sort((a,b)=>String(a.at).localeCompare(String(b.at))).map(a=><div key={a.id} className="border-t py-2">{a.label} · {beds.find(b=>b.source===a.id)?.label||t(String("Awaiting bed"))}</div>)}
  </section>)}</div>
  {open.length>0&&<p>{t(String("Unassigned"))} · {open.length} {beds.find(b=>!b.unavailable&&!b.allocation)&&<button className="partner-text-link" onClick={()=>select(beds.find(b=>!b.unavailable&&!b.allocation)!.label)}>{t(String("Review first open bed"))}</button>}</p>}
  <div className="grid gap-3 sm:grid-cols-3">{wardSummary(beds).map(([name,w])=><div key={name} className="rounded-2xl border p-4">
  <strong>{t(name)}</strong><p>{t("Available")} · {w.total-w.occupied-w.blocked} / {w.total}</p>
  <progress className="w-full accent-[#0B5C4C]" aria-label={t("Occupied")} max={w.total} value={w.occupied}/>
  <p>{t("Occupied")} · {w.occupied} · {t("Maintenance")} · {w.blocked}</p></div>)}</div>
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><p className="font-medium text-[#0B1F3A]">{t("Occupied")} · {occupied} / {beds.length}</p>
    <p>{t("Available")} · {beds.length-occupied-blocked} &nbsp; {t("Maintenance")} · {blocked}</p></div>
   <Command op="register" label="Add bed"><label>{t("Ward and bed")}<input className="editorial-field mt-1" name="unit" required maxLength={80} placeholder="A / 201"/></label></Command>
  </div>
  {beds.length>0&&<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
    {beds.map(b=><button type="button" key={b.label} aria-pressed={selected===b.label} onClick={()=>select(b.label)}
      className={`rounded-2xl border p-4 text-start break-words aria-pressed:ring-2 aria-pressed:ring-[#0B5C4C] ${b.unavailable?"border-amber-200 bg-amber-50":b.allocation?"border-slate-200 bg-[#F4F5F4]":"border-[#cee7da] bg-[#eff7f3]"}`}>
      <strong className="block text-lg font-medium uppercase text-[#0B1F3A]">{b.label}</strong>
      <span className="text-xs">{t(b.unavailable?"Maintenance":b.allocation?"Occupied":"Available")}</span>
    </button>)}
  </div>}
  {bed&&<div key={bed.label} className="space-y-2 rounded-2xl border border-slate-200 p-4">
    <h3 className="font-medium uppercase">{bed.label} {bed.source&&admissions.find(a=>a.id===bed.source)?.label}</h3>
    {bed.allocation?<OperationForm kind="release" source={bed.allocation}/>:<>
      <Command op={bed.unavailable?"restore":"block"} unit={bed.label} label={bed.unavailable?"Restore bed":"Start maintenance"}/>
      {!bed.unavailable&&open.map(a=><details key={a.id}><summary className="cursor-pointer text-[#0B5C4C]">{t("Allocate bed")} · {a.label}</summary>
        <OperationForm kind="bed" source={a.id} bedLabel={bed.label}/></details>)}
    </>}
  </div>}
  <div className="border-t border-slate-200 pt-5">
   <select className="editorial-field" aria-label={t("Operating theatres")} value={room} onChange={e=>filter(e.target.value)}><option value="">{t("All")}</option>{Array.from(new Set(slots.map(s=>s.room))).map(r=><option key={r}>{r}</option>)}</select>
   <Simulation slots={slots}/>
   <CareCalendar title={t("Operating theatres")} entries={slots.filter(s=>!room||s.room===room).map(s=>({id:s.id,at:s.starts,end:s.ends,title:s.room.toUpperCase()+" · "+name(s.caseId),status:s.team||undefined}))}/>
   <details className="my-3 print:hidden"><summary className="cursor-pointer font-medium text-[#0B5C4C]">{t("Reserve theatre")}</summary>
    <label className="my-4 flex items-center gap-2"><input type="checkbox" checked={maintenance} onChange={e=>setMaintenance(e.target.checked)}/>{t("Maintenance")}</label>
    <Command key={String(maintenance)} op={maintenance?"maintenance":"book"} label={maintenance?"Start maintenance":"Reserve theatre"}>
     <label>{t("Operating theatre")}<input className="editorial-field" required name="unit" maxLength={40}/></label>
     {!maintenance&&<>
       <label>{t("Case")}<select required name="case_id" className="editorial-field"><option value="">{t("Choose")}</option>{admissions.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
       <label>{t("Team code")}<input required maxLength={60} className="editorial-field" name="team"/></label>
     </>}
     {["start","end"].map(x=><label key={x}>{t(x==="start"?"Starts":"Ends")} · IST<input required type="datetime-local" name={x} className="editorial-field"/></label>)}
    </Command>
   </details>
   {slots.map(s=><details className="border-t py-2 print:hidden" key={s.id}><summary className="cursor-pointer">{s.room.toUpperCase()} · {name(s.caseId)} · {new Date(s.starts).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</summary>
     {s.caseId&&<MoveSlot id={s.id} previous={s.starts}/>}<Command op="cancel" id={s.id} label="Cancel reservation"/></details>)}
  </div>
 </div>;
}
