"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { responseJson } from "@/lib/http-response";

const transitions: Record<string,string[]> = {
 request:["scheduled","withdrawn"], scheduled:["admitted","scheduled","withdrawn"],
 admitted:["treatment","discharge"], treatment:["discharge","treatment"],
 discharge:["follow_up"], follow_up:["reviewed","follow_up"], reviewed:["follow_up"],
};
const labels:Record<string,string>={
 request:"Request admission",withdrawn:"Withdraw admission",scheduled:"Schedule admission",
 admitted:"Record admission",treatment:"Record treatment update",discharge:"Record discharge",
 follow_up:"Schedule follow-up",reviewed:"Record follow-up review",expense:"Record cost",
 visa:"Visa update",insurance:"Insurance update",recovery:"Recovery note",rating:"Rate completed service",
};
export function JourneyForm({caseId,hospital,patient,previous,stage,order}:{
 caseId?:string;hospital?:string;patient:boolean;previous?:string;stage?:string;order?:string;
}){
  const {t:uiLabel}=useInterfaceLanguage();
 const options=order?["rating"]:!hospital?["expense","visa","insurance","recovery"]:
   patient?(!stage||stage==="withdrawn"?["request"]:["request","scheduled"].includes(stage)?["withdrawn"]:[]):transitions[stage||""]||[];
 const [kind,setKind]=useState(options[0]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const router=useRouter();
 if(!options.length)return null;
 const scheduled=["scheduled","follow_up"].includes(kind);
 if(order&&message==="Saved.")return <FeedbackMessage tone="success">Rating submitted.</FeedbackMessage>;
 return <form className="space-y-3" onSubmit={async event=>{
   event.preventDefault();
   if(busy)return;
   const form=event.currentTarget;
   const values=Object.fromEntries(new FormData(form));
   if(hospital&&!window.confirm(labels[kind]+"? This update is shared with the patient, hospital and assigned care staff."))return;
   setBusy(true);setMessage("");
   try {
     await responseJson(await fetch("/api/journey",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({...values,caseId,hospital,previous,order,kind,when:values.when?new Date(String(values.when)).toISOString():null})}));
     form.reset();setMessage("Saved.");router.refresh();
   } catch(e){setMessage((e as Error).message);} finally{setBusy(false);}
 }}>
   {options.length>1&&<select aria-label={uiLabel("Update type")} value={kind} onChange={e=>{setMessage("");setKind(e.target.value);}} className="editorial-field">
     {options.map(k=><option key={k} value={k}>{labels[k]}</option>)}
   </select>}
   {order?<label><UiCopy value="Anonymous service rating"/>
     <select className="editorial-field" required name="stars" defaultValue=""><option value="">Choose a rating</option>
       {[1,2,3,4,5].map(n=><option value={n} key={n}>{n} / 5</option>)}
     </select></label>:<>
    <label className="block">{kind==="expense"?uiLabel("Cost item"):uiLabel("Update details")}
      <input className="editorial-field" list={kind==="expense"?"cost-categories":undefined} name="note" required maxLength={600} placeholder={hospital?"Scheduling details only. No medical records.":"Add a short description"}/>
    </label>
    {kind==="expense"&&<datalist id="cost-categories">{["Investigations","Consultations","Implants","Hospital stay","Attendant","Flights","Visa","Accommodation","Transfers","Interpreter","Rehabilitation","Medication","Follow-up","Contingency"].map(s=><option key={s} value={s}/>)}</datalist>}
    {scheduled&&<label className="block"><UiCopy value="Date and time in your device time zone"/><input type="datetime-local" required name="when" className="editorial-field"/></label>}
    {kind==="expense"&&<div className="grid gap-3 sm:grid-cols-3">
      <label><UiCopy value="Currency"/><input className="editorial-field" name="currency" defaultValue="USD" required pattern="[A-Z]{3}"/></label>
      {["estimated","actual"].map(key=><label key={key}>{key==="estimated"?uiLabel("Planned"):uiLabel("Spent")}<input className="editorial-field" name={key} type="number" min="0" max="999999999.99" step="0.01" required/></label>)}
    </div>}
   </>}
   <button className="editorial-button" disabled={busy}>{busy?uiLabel("Saving…"):labels[kind]}</button>
   <FeedbackMessage role="status">{message}</FeedbackMessage>
 </form>;
}
