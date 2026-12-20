"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {responseJson} from "@/lib/http-response";
import {useLanguage} from "@/context/language-context";
const labels:Record<string,string[]>={
 guide:["Submit for peer review","Condition or specialty","Educational summary, related services and public clinical source URL"],
 bed:["Allocate bed","Unique ward / bed number","Department and treating team"],
 programme:["Assign programme","Programme name","Exercises, frequency, safety instructions and review goals"],
 vehicle:["Register vehicle","Registration number","Vehicle description and verification reference"],
 invoice:["Reconcile settlement","Bank statement reference","Net amount received"],
 assessment:["Record daily assessment","","Progress and questions for your clinician"],
 closure:["Approve sign-in removal"],retry:["Retry sign-in removal"],pickup:["Issue pickup code"],
 verify:["Confirm pickup"],release:["Release bed"],complete:["Complete programme"],
 approve:["Approve"],reject:["Reject"],retire:["Withdraw"],
 en_route:["Start trip"],delayed:["Report delay"],completed:["Complete trip"]
};
export function OperationForm({kind,source,vehicles=[]}:{kind:string;source?:string;vehicles?:{id:string;label:string}[]}){
 const {t}=useLanguage();
 const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [button,label,note]=labels[kind]||[];
 const closure=kind==="closure"||kind==="retry";
 if(!button)return null;
 return <form className="my-3 space-y-2" onSubmit={async e=>{
   e.preventDefault();
   const form=e.currentTarget;
   if(busy||!confirm(closure?"Disable the patient account and remove sign-in access? This action cannot be undone here.":t(button)+"?"))return;
   const data=Object.fromEntries(new FormData(form));
   if(kind==="assessment")data.label=data.pain+"/"+data.mobility;
   setBusy(true);
   try{
     const trip=["en_route","delayed","completed"].includes(kind);
     await responseJson(await fetch(trip?"/api/partner/task-status":"/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(trip?{taskId:source,status:kind}:{kind,source,...data})}));
     form.reset();setMessage(t("Saved."));router.refresh();
   }catch(err){setMessage((err as Error).message);}finally{setBusy(false);}
 }}>
   {label&&<label className="block">{t(label)}<input name="label" className="editorial-field" maxLength={160} required/></label>}
   {kind==="assessment"&&["pain","mobility"].map(k=><label className="block" key={k}>{k==="pain"?"Pain (0 none to 10 worst)":"Mobility (0 lowest to 10 highest)"}<input name={k} required type="number" min="0" max="10" className="editorial-field"/></label>)}
   {note&&<label className="block">{t(note)}<textarea name="note" maxLength={2000} className="editorial-field" required/></label>}
   {["vehicle","programme"].includes(kind)&&<label className="block">{kind==="vehicle"?"Verification expiry":"Review date"}<input className="editorial-field" type="date" name="due" required/></label>}
   {kind==="verify"&&<label className="block">Pickup code<input name="code" className="editorial-field" required pattern="[0-9]{6}" inputMode="numeric"/></label>}
   {kind==="pickup"&&<select required name="vehicle" className="editorial-field" aria-label="Verified vehicle"><option value="">Choose verified vehicle</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select>}
   {closure&&<label className="block"><input required type="checkbox" value="yes" name="confirm"/> I verified the patient request, identity and outstanding obligations.</label>}
   <button className="editorial-button-outline" disabled={busy}>{t(button)}</button>
   <p role="status">{message}</p>
 </form>;
}
export function PrintReport(){
 return <button className="editorial-button-outline print:hidden" onClick={()=>window.print()}>Print / Save PDF</button>;
}
