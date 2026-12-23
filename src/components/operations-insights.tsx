"use client";
import {Monitor} from "./followthrough";
import {AdminReport} from "./ops-extension";
import {Revenue} from "@/components/care-tools";
import {useState,useEffect} from "react";
import {coordinate} from "@/lib/coordination-client";
import {notify} from "./feedback";
const usd=(amount:number)=>amount.toLocaleString("en-US",{style:"currency",currency:"USD"});
export function OperationsInsights(){
 const [metrics,set]=useState<any>(),[rows,list]=useState<any[]>([]),[id,choose]=useState(""),[busy,lock]=useState(false);
 const hospital=rows.find(r=>r.id===id),point=hospital?.mb_points;
 const refresh=()=>Promise.all([coordinate("analytics"),coordinate("locations")]).then(([m,h])=>{set(m);list(h)}).catch(()=>notify("Unable to refresh operational reports.","error"));
 useEffect(()=>{void refresh()},[]);
 return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
 <div className="flex justify-between items-center"><h2 className="text-xl">Conversion and payments</h2><button className="partner-text-link" onClick={refresh}>Refresh</button></div>
 <Revenue/><Monitor/>
 {metrics&&<>
 <AdminReport metrics={metrics}/>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
 ["Cases",metrics.cases],["Verified offers · cases",metrics.quoted],["Accepted · cases",metrics.accepted],["Case conversion",metrics.cases?(100*metrics.accepted/metrics.cases).toFixed(1)+"%":"—"],
 ["Accepted quotes",usd(metrics.value)],["Recorded payments",usd(metrics.payments/100)],["Refunds",usd(metrics.refunds/100)],["Net recorded",usd((metrics.payments-metrics.refunds)/100)]
 ].map(([label,v])=><div key={label} className="rounded-xl bg-[#eff7f3] p-4">{label}<p className="text-lg font-medium text-[#0B5C4C]">{v}</p></div>)}</div>
 <p>All cases with a currently accepted verified offer divided by all cases. Payments and refunds come from the billing ledger. Net receipts exclude platform fees and operating costs.</p></>}
 <details><summary className="cursor-pointer font-medium">Verify hospital map locations</summary>
 <select className="editorial-field mt-3" value={id} onChange={e=>choose(e.target.value)}><option value="">Choose hospital</option>{rows.map(r=><option key={r.id} value={r.id}>{r.name} · {r.city} {r.mb_points?"✓":""}</option>)}</select>
 {hospital&&<form key={id+point?.reviewed_at} className="mt-3 space-y-3" onSubmit={async e=>{
 e.preventDefault();if(busy||!confirm("Publish the verified coordinates for this branch?"))return;
 const f=new FormData(e.currentTarget);lock(true);
 try{await coordinate("verify",{id,version:point?.reviewed_at,lat:Number(f.get("lat")),lon:Number(f.get("lon")),evidence:f.get("evidence"),checked:f.has("checked")});await refresh();notify("Location saved.","success")}catch{notify("Check the source URL and coordinates or refresh the record.","error")}finally{lock(false)}
 }}>
 <div className="grid gap-3 sm:grid-cols-2">{["lat","lon"].map(k=><label key={k}>{k==="lat"?"Latitude":"Longitude"}<input className="editorial-field" type="number" step="any" name={k} defaultValue={point?.[k]} required/></label>)}</div>
 <label className="block">Public source URL · HTTPS without query parameters<input type="url" className="editorial-field" name="evidence" defaultValue={point?.evidence} required/></label>
 <label className="block"><input type="checkbox" name="checked" required/> I verified this exact branch against its official listing.</label>
 <button disabled={busy} className="editorial-button">Publish location</button>
 {point&&<button className="editorial-button-outline ms-2" type="button" disabled={busy} onClick={async()=>{if(!confirm("Remove this marker?"))return;lock(true);try{await coordinate("remove",{id,version:point.reviewed_at});await refresh();notify("Location removed.","success")}catch{notify("Refresh this record.","error")}finally{lock(false)}}}>Remove marker</button>}
 </form>}</details></section>
}
