"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {responseJson} from "@/lib/http-response";
export function Blackouts({items,periods}:{items:{id:string;label:string}[];periods:{resource:string;starts:string;ends:string;id:string}[]}){
  const {t:uiLabel}=useInterfaceLanguage();
 const router=useRouter();
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 async function update(payload:object){
   if(busy||!confirm("Update this resource calendar?"))return;
   setBusy(true);
   try{
     await responseJson(await fetch("/api/tasks",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({inventory:true,...payload})}));
     setStatus("Calendar updated.");router.refresh();
   }catch(err){setStatus((err as Error).message);}finally{setBusy(false);}
 }
 return <details className="border-t pt-3"><summary className="cursor-pointer"><UiCopy value="Block resources and holidays"/></summary>
 {!items.length?<p><UiCopy value="Add a resource in service bookings first."/></p>:<form className="space-y-3" onSubmit={e=>{
    e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));
    update({...values,starts:new Date(String(values.starts)).toISOString(),ends:new Date(String(values.ends)).toISOString()});
 }}>
   <p><UiCopy value="Enter local time. Weekly blocks repeat every 168 hours. Existing bookings take priority."/></p>
   <select className="editorial-field" name="resource" aria-label={uiLabel("Resource")}>{items.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select>
   <label className="block"><UiCopy value="From"/><input name="starts" type="datetime-local" required className="editorial-field"/></label>
   <label className="block"><UiCopy value="Until"/><input name="ends" type="datetime-local" required className="editorial-field"/></label>
   <label className="block"><UiCopy value="Weeks"/><input name="weeks" type="number" min="1" max="12" defaultValue="1" required className="editorial-field"/></label>
   <button disabled={busy} className="editorial-button-outline"><UiCopy value="Block dates"/></button>
 </form>}
 {periods.map(p=><p className="py-2" key={p.id}>{items.find(i=>i.id===p.resource)?.label} · {new Date(p.starts).toUTCString()} – {new Date(p.ends).toUTCString()} <button disabled={busy} className="underline" onClick={()=>update({action:"remove",resource:p.resource,id:p.id})}><UiCopy value="Remove"/></button></p>)}
 <FeedbackMessage role="status">{status}</FeedbackMessage></details>;
}
