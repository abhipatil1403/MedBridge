"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {responseJson} from "@/lib/http-response";
export function Blackouts({items,periods}:{items:{id:string;label:string}[];periods:{resource:string;starts:string;ends:string;id:string}[]}){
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
 return <details className="border-t pt-3"><summary className="cursor-pointer">Block resources and holidays</summary>
 {!items.length?<p>Add a resource in service bookings first.</p>:<form className="space-y-3" onSubmit={e=>{
    e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));
    update({...values,starts:new Date(String(values.starts)).toISOString(),ends:new Date(String(values.ends)).toISOString()});
 }}>
   <p>Enter local time. Weekly blocks repeat every 168 hours. Existing bookings take priority.</p>
   <select className="editorial-field" name="resource" aria-label="Resource">{items.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}</select>
   <label className="block">From<input name="starts" type="datetime-local" required className="editorial-field"/></label>
   <label className="block">Until<input name="ends" type="datetime-local" required className="editorial-field"/></label>
   <label className="block">Weeks<input name="weeks" type="number" min="1" max="12" defaultValue="1" required className="editorial-field"/></label>
   <button disabled={busy} className="editorial-button-outline">Block dates</button>
 </form>}
 {periods.map(p=><p className="py-2" key={p.id}>{items.find(i=>i.id===p.resource)?.label} · {new Date(p.starts).toUTCString()} – {new Date(p.ends).toUTCString()} <button disabled={busy} className="underline" onClick={()=>update({action:"remove",resource:p.resource,id:p.id})}>Remove</button></p>)}
 <p role="status">{status}</p></details>;
}
