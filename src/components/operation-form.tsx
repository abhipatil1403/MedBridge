"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {responseJson} from "@/lib/http-response";
import {useLanguage} from "@/context/language-context";
import {REHAB_TEMPLATES,formatRehabThreshold} from "@/lib/rehab-library";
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
export function OperationForm({kind,source,vehicles=[],bedLabel}:{bedLabel?:string;kind:string;source?:string;vehicles?:{id:string;label:string}[]}){
  const {t:uiLabel}=useInterfaceLanguage();
 const {t}=useLanguage();
 const router=useRouter(),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [button,label,note]=labels[kind]||[];
 const [templateId,setTemplateId]=useState("");
 const [painMax,setPainMax]=useState("8");
 const [mobilityMin,setMobilityMin]=useState("2");
 const closure=kind==="closure"||kind==="retry";
 const selectedTemplate=REHAB_TEMPLATES.find(item=>item.id===templateId);
 if(!button)return null;
 return <form className="my-3 space-y-2" onSubmit={async e=>{
   e.preventDefault();
   const form=e.currentTarget;
   if(busy||!confirm(closure?"Disable the patient account and remove sign-in access? This action cannot be undone here.":t(button)+"?"))return;
   const data=Object.fromEntries(new FormData(form)) as Record<string,string>;
   if(kind==="assessment")data.label=data.pain+"/"+data.mobility;
   if(kind==="programme"){
     const tag=formatRehabThreshold({
       painMax:data.painMax?Number(data.painMax):null,
       mobilityMin:data.mobilityMin?Number(data.mobilityMin):null,
     });
     delete data.painMax;
     delete data.mobilityMin;
     delete data.templateId;
     if(tag&&!String(data.note||"").includes("[Threshold:")){
       data.note=`${String(data.note||"").trim()}\n${tag}`.slice(0,2000);
     }
   }
   setBusy(true);
   try{
     const trip=["en_route","delayed","completed"].includes(kind);
     await responseJson(await fetch(trip?"/api/partner/task-status":"/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(trip?{taskId:source,status:kind}:{kind,source,...data})}));
     form.reset();setTemplateId("");setMessage(t("Saved."));router.refresh();
   }catch(err){setMessage((err as Error).message);}finally{setBusy(false);}
 }}>
   {kind==="programme"&&<label className="block text-xs text-[#475569]"><UiCopy value="Starter template (optional — edit before assigning)"/>
     <select name="templateId" value={templateId} onChange={e=>{
       const next=e.target.value;
       setTemplateId(next);
       const tpl=REHAB_TEMPLATES.find(item=>item.id===next);
       if(tpl){setPainMax(String(tpl.defaultPainMax));setMobilityMin(String(tpl.defaultMobilityMin));}
     }} className="editorial-field mt-1">
       <option value="">Blank programme</option>
       {REHAB_TEMPLATES.map(tpl=><option key={tpl.id} value={tpl.id}>{tpl.category} · {tpl.label}</option>)}
     </select>
   </label>}
   {label&&<label className="block">{t(label)}<input name="label" key={kind+":"+templateId} readOnly={!!bedLabel} defaultValue={bedLabel||(kind==="programme"?selectedTemplate?.label||"":"")} className="editorial-field" maxLength={160} required/></label>}
   {kind==="assessment"&&["pain","mobility"].map(k=><label className="block" key={k}>{k==="pain"?uiLabel("Pain (0 none to 10 worst)"):uiLabel("Mobility (0 lowest to 10 highest)")}<input name={k} required type="number" min="0" max="10" className="editorial-field"/></label>)}
   {note&&<label className="block">{t(note)}<textarea name="note" key={kind+":note:"+templateId} defaultValue={kind==="programme"?selectedTemplate?.note||"":""} maxLength={2000} className="editorial-field" required/></label>}
   {kind==="programme"&&<div className="grid gap-2 sm:grid-cols-2 text-xs">
     <label className="block"><UiCopy value="Alert me if pain is ≥ (1–10)"/><input name="painMax" type="number" min="1" max="10" value={painMax} onChange={e=>setPainMax(e.target.value)} className="editorial-field mt-1"/></label>
     <label className="block"><UiCopy value="Alert me if mobility is ≤ (0–9)"/><input name="mobilityMin" type="number" min="0" max="9" value={mobilityMin} onChange={e=>setMobilityMin(e.target.value)} className="editorial-field mt-1"/></label>
   </div>}
   {["vehicle","programme"].includes(kind)&&<label className="block">{kind==="vehicle"?uiLabel("Verification expiry"):uiLabel("Review date")}<input className="editorial-field" type="date" name="due" required/></label>}
   {kind==="verify"&&<label className="block"><UiCopy value="Pickup code"/><input name="code" className="editorial-field" required pattern="[0-9]{6}" inputMode="numeric"/></label>}
   {kind==="pickup"&&<select required name="vehicle" className="editorial-field" aria-label={uiLabel("Verified vehicle")}><option value="">Choose verified vehicle</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select>}
   {closure&&<label className="block"><input required type="checkbox" value="yes" name="confirm"/> <UiCopy value="I verified the patient request, identity and outstanding obligations."/></label>}
   <button className="editorial-button-outline" disabled={busy}>{t(button)}</button>
   <FeedbackMessage role="status">{message}</FeedbackMessage>
 </form>;
}
export function PrintReport(){
 return <button className="editorial-button-outline print:hidden" onClick={()=>window.print()}><UiCopy value="Print / Save PDF"/></button>;
}
