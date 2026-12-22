"use client";
import {FeedbackMessage} from "@/components/feedback";
import {useState,type ReactNode} from "react";
import {useLanguage} from "@/context/language-context";
import {OperationForm} from "./operation-form";
import {PrintRecord} from "./care-records";
import {dateKeyInZone} from "@/lib/calendar-grid";

type Option={id:string;label:string};
type Statement={id:string;doctor:string;date:string;fee:number;net:number|null;reference:string|null;state:string;recorded:string|null;answered:string|null};
type Review={id:string;name:string;active:boolean;type:string;review:string|null;kind:string;evidence:string};
type Consent={reports:boolean;enabled:boolean;active:boolean;programmes?:Option[];history?:{event:string;at:string}[]};
type Save=(op:string,id:string,input?:FormData)=>Promise<void>;
const date=(s:string|null)=>s?dateKeyInZone(new Date(s),"Asia/Kolkata"):"—";
const field="editorial-field min-w-0";
const box="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-[#0B1F3A] break-words";
function Panel<T>({title,op,id,task,children}:{title:string;op:string;id?:string;task?:string;children:(value:T,save:Save)=>ReactNode}){
 const {t}=useLanguage();
 const [data,set]=useState<T|null>(null),[busy,wait]=useState(false),[msg,say]=useState("");
 async function call(values:object){
   const res=await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"extension",...values})});
   const r=await res.json();
   if(!res.ok||!r.ok)throw Error(r.error||"Check details");
   return r.data;
 }
 async function run(action?:string,source?:string,form?:FormData){
   if(busy)return;
   const fields=Object.fromEntries(form||[]);
   if(action&&!confirm([t(({allow:"Allow daily recovery entry",deny:"Disable recovery entry",assess:"Record daily assessment",report:"Record external payment",confirmed:"Confirm receipt",disputed:"Dispute payment",closure:"Close hospital listing",accreditation:"Accreditation expires",fee:"Fee verified"} as Record<string,string>)[action]||action),source,...Object.values(fields),t("Confirm")].join("\n")))return;
   wait(true);say("");
   try{
     if(action){await call({...fields,op:action,id:source});say("Changes saved.");}
     set(await call({op,id,task}));
   }catch(e){set(null);say(e instanceof Error?e.message:"Check details");}
   finally{wait(false);}
 }
 return <details className={box} onToggle={e=>{if(e.currentTarget.open)void run();else set(null)}}>
   <summary className="cursor-pointer font-medium text-[#0B5C4C]">{t(title)}</summary>
   <FeedbackMessage role="status">{!busy&&msg}</FeedbackMessage>
   <fieldset className="min-w-0 space-y-3" disabled={busy}>
     {data!==null&&children(data,run)}
     <button type="button" className="text-[#0B5C4C] underline" onClick={()=>run()}>{t("Refresh")}</button>
   </fieldset>
 </details>;
}
function SelectSource({rows,choose}:{rows:Option[];choose:(id:string)=>ReactNode}){
 const [selected,set]=useState("");
 const {t}=useLanguage();
 return <>{!rows.length?<p>{t("No eligible records")}</p>:<select aria-label={t("Choose")} className={field} value={selected} onChange={e=>set(e.target.value)}>
  <option value="">{t("Choose")}</option>{rows.map(r=><option key={r.id} value={r.id}>{r.label} · {r.id.slice(-5)}</option>)}
 </select>}{rows.some(r=>r.id===selected)&&<div key={selected}>{choose(selected)}</div>}</>;
}
export function OperationPicker({kind}:{kind:string}){
 return <Panel<Option[]> title="Choose" op="choices" task={kind}>{rows=><SelectSource rows={rows} choose={id=><OperationForm kind={kind} source={id}/>}/>}</Panel>;
}
export function FamilyRecovery({grant,owner}:{grant:string;owner:boolean}){
 const {t}=useLanguage();
 return <Panel<Consent> title="Recovery permission" op="consent" id={grant}>{(data,save)=>owner?<div className="space-y-3">
  <p>{t("Shared care progress")} · {t(data.active?"Enabled":"Disabled")}</p>
  <p>{t("Reports")} · {t(data.reports?"Enabled":"Disabled")}</p>
  <PrintRecord title={t("Recovery permission")+" · "+grant.slice(-8)} lines={[new Date().toISOString(),...[["Shared care progress",data.active],["Reports",data.reports],["Recovery permission",data.enabled]].map(([k,v])=>t(String(k))+" · "+t(v?"Enabled":"Disabled")),...(data.history||[]).map(h=>h.at+" · "+t(h.event))]}/>
  <p>{t("Recovery permission")} · {t(data.enabled?"Enabled":"Disabled")}</p>
  {data.active&&<button type="button" className="editorial-button-outline" onClick={()=>save(data.enabled?"deny":"allow",grant)}>{t(data.enabled?"Disable recovery entry":"Allow daily recovery entry")}</button>}
  {data.history?.map((h,i)=><p key={i}>{new Date(h.at).toLocaleString()} · {t(({"Recovery enabled":"Allow daily recovery entry","Recovery disabled":"Disable recovery entry"} as Record<string,string>)[h.event]||h.event)}</p>)}
 </div>:<SelectSource rows={data.programmes||[]} choose={programme=>
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();void save("assess",grant,new FormData(e.currentTarget))}}>
     <input type="hidden" name="programme" value={programme}/>
     {["Pain","Mobility"].map(k=><label className="block" key={k}>{t(k)} (0–10)<input required type="number" min="0" max="10" className={field} name={k.toLowerCase()}/></label>)}
     <label>{t("Shared care progress")}<textarea required name="note" className={field} maxLength={1800}/></label>
     <button className="editorial-button">{t("Record daily assessment")}</button>
   </form>}/>}</Panel>;
}
export function SpecialistStatement({admin}:{admin:boolean}){
 const {t}=useLanguage();
 const [month,setMonth]=useState(""),[person,setPerson]=useState("");
 return <Panel<Statement[]> op="statement" title="Specialist statement">{(all,save)=>{
   const rows=all.filter(r=>(!month||date(r.date).startsWith(month))&&(!person||r.doctor===person));
   const total=(state?:string)=>"USD "+(rows.reduce((n,r)=>n+Math.round(100*Number(state?r.state===state?r.net:0:r.fee)),0)/100).toFixed(2);
   const summary=[t("Gross")+" "+total(),t("Receipt confirmed")+" "+total("confirmed"),t("Awaiting receipt")+" "+total("reported"),t("disputed")+" "+total("disputed")].join(" · ");
   const line=(r:Statement)=>[date(r.date),r.doctor,r.id.slice(-8),"USD "+r.fee,t(r.state==="reported"?"Awaiting receipt":r.state==="confirmed"?"Receipt confirmed":r.state==="due"?"Payment due":r.state),r.net!==null?"USD "+r.net:"",r.reference,date(r.recorded),date(r.answered)].filter(Boolean).join(" · ");
   return <>
     <div className="flex flex-wrap gap-2">
       <input aria-label={t("Month")} className={field} type="month" value={month} onChange={e=>setMonth(e.target.value)}/>
       {admin&&<select aria-label={t("Specialists")} className={field} value={person} onChange={e=>setPerson(e.target.value)}><option value="">{t("Specialists")}</option>{[...new Set(all.map(r=>r.doctor))].map(n=><option key={n}>{n}</option>)}</select>}
     </div>
     <p>{summary}</p>
     {rows.length?<PrintRecord title={t("Specialist statement")+" · "+month} lines={[summary,...rows.map(line)]}/>:<p>{t("No eligible records")}</p>}
     {rows.map(r=><article key={r.id} className="space-y-3 border-t py-3">
       <p>{line(r)}</p>
       {admin&&r.state==="due"&&<form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void save("report",r.id,new FormData(e.currentTarget))}}>
         <label>{t("Net")} USD<input className={field} required name="amount" type="number" step=".01" min=".01" max={r.fee}/></label>
         <label>{t("Payment reference")}<input className={field} required name="reference" minLength={3} maxLength={80}/></label>
         <button className="editorial-button">{t("Record external payment")}</button>
       </form>}
       {!admin&&r.state==="reported"&&["confirmed","disputed"].map(op=><button type="button" key={op} className="editorial-button-outline me-2" onClick={()=>save(op,r.id)}>{t(op==="confirmed"?"Confirm receipt":"Dispute payment")}</button>)}
     </article>)}
   </>;
 }}</Panel>;
}

export function ProviderReviews(){
 const {t}=useLanguage();
 const [filter,setFilter]=useState(""),[onlyDue,setDue]=useState(false);
 const today=date(new Date().toISOString());
 const due=(r:Review)=>r.active&&(!r.review||(r.type==="doctor"?Date.parse(today)-Date.parse(r.review)>=90*86400000:r.review<=today));
 return <Panel<Review[]> title="Provider reviews" op="providers">{(all,save)=><>
   <input className={field} type="search" placeholder={t("Search")} aria-label={t("Search")} value={filter} onChange={e=>setFilter(e.target.value)}/>
   <label className="flex gap-2"><input type="checkbox" checked={onlyDue} onChange={e=>setDue(e.target.checked)}/>{t("Review due")} · {all.filter(due).length}</label>
   {all.filter(r=>(!onlyDue||due(r))&&r.name.toLowerCase().includes(filter.toLowerCase())).map(r=><details className="border-t py-2" key={r.id}>
     <summary className="cursor-pointer">{r.name} · {t(r.type==="doctor"?"Fee verified":"Accreditation expires")} · {r.kind==="closure"?t("Close hospital listing"):r.review||"—"} {due(r)?t("Review due"):""} {!r.active&&t("Disabled")}</summary>
     <p>{r.evidence}</p>
     {r.active&&(r.type==="doctor"?["fee"]:["accreditation","closure"]).map(op=><form key={op} className="mt-3 flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();void save(op,r.id,new FormData(e.currentTarget))}}>
       {op!=="closure"&&<label>{t(op==="fee"?"Fee verified":"Accreditation expires")}<input className={field} type="date" name="date" required max={op==="fee"?today:undefined}/></label>}
       <label>{t("Evidence reference")}<input className={field} required minLength={5} maxLength={300} name="reference"/></label>
       <button className="editorial-button-outline">{t(op==="closure"?"Close hospital listing":"Save")}</button>
     </form>)}
   </details>)}
 </>}</Panel>;
}
