"use client";
import {useEffect,useState} from "react";
import {coordinate} from "@/lib/coordination-client";
import {extractFields} from "@/lib/workspace-extensions";
import {estimate,reportLines,nextGap,type Block,type Service} from "@/lib/care-tools";
import {compareOffers,type Offer} from "@/lib/journey-planning";
import {notify} from "./feedback";
import {useLanguage} from "@/context/language-context";

const box="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-[#475569]";
const field="editorial-field";
const action="editorial-button-outline";
function failed(){notify("Unavailable or changed. Check your permissions and refresh.","error")}
export function Waitlist({id,choose}:{id:string;choose:(start:string)=>void}){
 const [row,set]=useState<any>(),[busy,lock]=useState(false);
 const {t:translate}=useLanguage();
 useEffect(()=>{let live=true;coordinate("queue",{id}).then(v=>{if(live)set(v)}).catch(()=>{if(live)set(null)});return()=>{live=false}},[id]);
 async function change(op:string){
 if(op!=="queue"&&!confirm(translate(op==="join"?"Receive opening alerts for 30 days?":op==="take"?"Use this time in your request? Booking is separate.":"Leave the waiting list?")))return;
 lock(true);try{const v=await coordinate(op,{id,entry:row?.id});if(op==="take"){choose(v.start);set({});notify("Time selected. Review your request before submitting.","success")}else set(v)}catch{failed()}finally{lock(false)}
 }
 return <div className="my-2 flex flex-wrap items-center gap-3">
 {row?.start&&<button type="button" disabled={busy} className={action} onClick={()=>change("take")}>{translate("Use opening")} · {new Date(row.start).toLocaleString()} · {translate("Expires")} {new Date(row.deadline).toLocaleTimeString()}</button>}
 {row&&<button type="button" disabled={busy} className="partner-text-link" onClick={()=>change(row.id?"leave":"join")}>{translate(row.id?"Leave waiting list":"Notify me of openings")}</button>}
 {(row===null||row?.id)&&<button type="button" disabled={busy} onClick={()=>change("queue")}>{translate("Refresh")}</button>}</div>
}

type Package={id:string;quote_id:string;items:Record<string,number>;name:string};
export function PackageBuilder({id,offers,budget,today}:{id:string;offers:Offer[];budget:number;today:string}){
 const [data,set]=useState<{services:Service[];saved:Package[]}>(),[name,title]=useState(""),[quote,pick]=useState(""),[items,add]=useState<Record<string,number>>({}),[busy,lock]=useState(false),[city,locate]=useState(""),[limit,cap]=useState(budget);
 const {t:translate}=useLanguage();
 const ranked=compareOffers(offers,{city,budget:limit,days:0,strict:false,priority:"cost"},today);
 const selected=ranked.find(r=>r.o.id===quote);
 async function run(op:string,key?:string){
 if(op!=="packages"&&!confirm(translate(op==="save"?"Save this estimate?":"Delete this estimate?")))return;
 lock(true);try{set(await coordinate(op,{id,name,quote,items,package:key}));if(op!=="packages"){title("");notify("Changes saved.","success")}}catch{failed()}finally{lock(false)}
 }
 const services=data?.services||[],cost=estimate(services,items,selected?.o.total_amount_usd??null);
 return <details className={box} onToggle={e=>{if(e.currentTarget.open&&!data&&!busy)void run("packages")}}>
 <summary className="cursor-pointer font-medium text-[#0B5C4C]">{translate("Build a care package")}</summary>
 {!data?<button disabled={busy} onClick={()=>run("packages")}>{translate(busy?"Loading…":"Retry")}</button>:<>
 <div className="flex flex-wrap gap-3"><label>{translate("Preferred city")}<input className={field} value={city} onChange={e=>locate(e.target.value)}/></label>
 <label>{translate("Budget")} · USD<input type="number" className={field} min={0} value={limit||""} onChange={e=>cap(+e.target.value)}/></label></div>
 <p>{translate("Sorted by quote fit, not clinical quality. Select a current offer.")}</p>
 {!ranked.length&&<p>{translate("A verified quote is required.")}</p>}
 {ranked.map(({o,reasons,issues,current})=><label key={o.id} className="block"><input type="radio" name="package-quote" disabled={!current} checked={o.id===quote} onChange={()=>pick(o.id)}/> {o.hospital?.name} · USD {o.total_amount_usd??"—"} · {[...reasons,...issues].join(" · ")}</label>)}
 <div className="max-h-64 overflow-auto">{services.map(s=><div key={s.id} className="flex flex-wrap items-center gap-3 border-b py-2">
 <label className="flex flex-1 items-center gap-3"><input type="number" min={0} max={999} className="w-16 rounded-lg border p-2" value={items[s.id]||""} placeholder="0" onChange={e=>{const next={...items};const n=Math.min(999,Math.floor(+e.target.value));if(n>0)next[s.id]=n;else delete next[s.id];add(next)}}/>
 {s.title} · {s.city} · {s.currency} {s.price??"—"} / {s.unit}</label>
 {items[s.id]>0&&<a className="partner-text-link" href={"/partner-with-us?service="+s.id+"&units="+items[s.id]+"#partner-services"} onClick={()=>sessionStorage.setItem("package-case",id)}>{translate("Request service")}</a>}</div>)}</div>
 <p>{translate("Current estimate")} · {cost.totals.join(" + ")} · {translate("Unknown costs")} {cost.unknown}</p>
 <p>{translate("Check for services already included. Saving does not reserve services or lock prices.")}</p>
 <input className={field} maxLength={70} placeholder={translate("Package name")} value={name} onChange={e=>title(e.target.value)}/>
 <button className={action} disabled={busy||!selected?.current||!name.trim()} onClick={()=>run("save")}>{translate("Save")}</button>
 {data.saved.map(v=><div key={v.id} className="flex justify-between gap-2"><button onClick={()=>{pick(v.quote_id);add(v.items);title(v.name+" 2")}}>{translate("Load")} · {v.name}</button><button disabled={busy} onClick={()=>run("delete",v.id)}>{translate("Delete")}</button></div>)}
 <button className="partner-text-link" onClick={()=>{add({});pick("");title("")}}>{translate("Clear")}</button></>}
 </details>
}
export function CommunicationHub({entries}:{entries:{id:string;kind:string;label:string;body:string;at:string|null;href:string}[]}){
 const [q,search]=useState(""),[kind,filter]=useState(""),[hidden,hide]=useState(false);
 const {t:translate}=useLanguage();
 const rows=entries.filter(e=>(!kind||e.kind===kind)&&(e.label+" "+e.body).toLowerCase().includes(q.toLowerCase()));
 return <div className="space-y-3"><input className={field} placeholder={translate("Search messages")} value={q} onChange={e=>search(e.target.value)}/>
 <select aria-label={translate("Filter")} className={field} onChange={e=>filter(e.target.value)}><option value="">{translate("All")}</option>{Array.from(new Set(entries.map(e=>e.kind))).map(k=><option key={k}>{k}</option>)}</select>
 <button className="partner-text-link" onClick={()=>hide(!hidden)}>{translate(hidden?"Show previews":"Hide previews")}</button>
 {!rows.length&&<p>{translate("No matching messages")}</p>}
 {rows.map(e=><a key={e.id} href={e.href} className="block border-t py-3"><strong className="text-[#0B5C4C]">{e.kind} · {e.label}</strong> {e.at&&new Date(e.at).toLocaleString()}{!hidden&&<p className="whitespace-pre-wrap break-words">{e.body}</p>}</a>)}</div>
}
export function ReportReview(){
 const [text,write]=useState(""),[busy,lock]=useState(false);
 const {t:translate}=useLanguage();
 return <section className={box}><h2 className="text-lg">{translate("Review report text")}</h2>
 <p>{translate("English image recognition runs on this device. Check excerpts against the original. No interpretation or automatic sharing.")}</p>
 <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(file.size>8000000)return notify("Image too large","error");lock(true);write("");try{write(await (await import("@/lib/report-ocr")).readReportImage(file))}catch{notify("Could not read this image.","error")}finally{lock(false)}}}/>
 <textarea className={field} disabled={busy} maxLength={12000} placeholder={translate(busy?"Reading…":"Paste or correct report text")} value={text} onChange={e=>write(e.target.value)}/>
 {extractFields(text).map((row,i)=><p className="border-b py-2" key={i}><strong>{row.field}</strong> · <mark>{row.value}</mark></p>)}
 {text&&<><button className={action} onClick={()=>write("")}>{translate("Clear")}</button><p>{translate("Matching lines")} · {reportLines(text).length}</p><ul className="max-h-52 overflow-auto break-words">{reportLines(text).map((line,i)=><li key={i}>{line}</li>)}</ul></>}</section>
}
export function Simulation({slots}:{slots:Block[]}){
 const [id,pick]=useState(""),[delay,set]=useState(30);
 const {t:translate}=useLanguage();
 const slot=slots.find(s=>s.id===id),result=slot&&nextGap(slots,slot,delay);
 return <div className={box}><select className={field} value={id} onChange={e=>pick(e.target.value)}><option value="">{translate("Simulate theatre delay")}</option>{slots.map(s=><option key={s.id} value={s.id}>{s.room} · {new Date(s.starts).toLocaleString()}</option>)}</select>
 {result&&<><label>{translate("Delay in minutes")}<input className={field} type="number" min={0} max={1440} value={delay} onChange={e=>set(Math.min(1440,Math.max(0,+e.target.value)))}/></label>
 <p>{translate("Next gap in loaded room and team schedules")} · {new Date(result.start).toLocaleString()} – {new Date(result.end).toLocaleString()} · {result.blockers.length} {translate("conflicts avoided")}</p><p>{translate("Simulation only. Confirm staffing before rescheduling.")}</p></>}</div>
}
export function RouteStops({id,editable}:{id:string;editable:boolean}){
 const [row,set]=useState<any>(),[busy,lock]=useState(false);
 const {t:label}=useLanguage();
 async function run(op:string){
 lock(true);
 try{set(await coordinate(op,{...row,id}));if(op==="route")notify("Changes saved.","success")}
 catch{set(undefined);failed()}finally{lock(false)}
 }
 return <details className="w-full space-y-2 text-sm" onToggle={e=>{if(e.currentTarget.open)void run("stops");else set(undefined)}}>
 <summary className="cursor-pointer text-[#0B5C4C]">{label("Pickup and destination")}</summary>
 {row?editable?<><p>{label("Use public meeting points only. Do not include personal details.")}</p>
 {["pickup","destination"].map(key=><label className="block" key={key}>{label(key==="pickup"?"Pickup":"Destination")}<input className={field} disabled={busy} maxLength={100} value={row[key]||""} onChange={e=>set({...row,[key]:e.target.value})}/></label>)}
 <button type="button" disabled={busy||!row.pickup?.trim()||!row.destination?.trim()} className={action} onClick={()=>{if(confirm(label("Save and notify the assigned driver?")))void run("route")}}>{label("Save")}</button></>:<p>{row.pickup?row.pickup+" → "+row.destination:label("Meeting points pending")}</p>:<button type="button" disabled={busy} onClick={()=>run("stops")}>{label("Refresh")}</button>}
 </details>
}

export function Revenue(){
 const [data,set]=useState<any>(),[rate,adjust]=useState(0);
 const {t:translate}=useLanguage();
 return <details className={box} onToggle={e=>{if(e.currentTarget.open)coordinate("audit").then(set).catch(failed)}}><summary className="cursor-pointer text-[#0B5C4C]">{translate("Revenue, demand and catalogue quality")}</summary>
 {data&&<><p>{translate("Waiting for consultations")} · {data.queue}</p><label>{translate("Illustrative commission %")}<input type="number" min={0} max={100} className={field} value={rate} onChange={e=>adjust(Math.min(100,Math.max(0,+e.target.value)))}/></label>
 <p>{translate("Recorded net USD and estimated commission. Record a single month-end commission snapshot. No money is transferred.")}</p>
 {data.months.map((m:any)=>{
 const snapshot=data.commissions?.find((c:any)=>c.period===m.period);
 const bp=Math.round(rate*100);
 return <div className="flex flex-wrap items-center justify-between gap-2" key={m.period}>
 <span>{m.period} · {(m.net/100).toFixed(2)} / {((snapshot?.amount??Math.round(m.net*bp/10000))/100).toFixed(2)}</span>
 {snapshot?<strong>{translate("Recorded")} · {snapshot.bp/100}% {snapshot.net!==m.net&&translate("Net changed since recording")}</strong>:
 m.net>0&&m.period<new Date().toISOString().slice(0,7)&&<button disabled={!bp} className={action} onClick={async()=>{
 if(!confirm(translate("Record this one-time snapshot?")+" "+m.period+" · "+bp/100+"%"))return;
 try{set(await coordinate("commission",{month:m.period,net:m.net,bp}));notify("Changes saved.","success")}catch{failed()}
 }}>{translate("Record commission")}</button>}</div>
 })}
 <div className="max-h-64 overflow-auto"><table className="w-full text-start"><thead><tr>{["City","Listings","Verified pins","Missing or older than 90 days","Quoted cases"].map(k=><th key={k}>{translate(k)}</th>)}</tr></thead><tbody>{data.cities.map((c:any,i:number)=><tr key={i}>{[c.city,c.listings,c.pins,c.stale,c.demand].map((v,j)=><td className="p-2 text-center" key={j}>{v??"—"}</td>)}</tr>)}</tbody></table></div></>}</details>
}
