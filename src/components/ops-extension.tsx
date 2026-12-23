"use client";
import {useState} from "react";
import {useLanguage} from "@/context/language-context";
import {coordinate} from "@/lib/coordination-client";
import {notify} from "./feedback";
import {overlaps} from "@/lib/workspace-extensions";
const button="editorial-button-outline",box="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm";
export function RoomGrid({day,rooms,slots}:{day:string;rooms:string[];slots:{starts:string;ends:string;resource?:string;status:string}[]}){
 const {t:label}=useLanguage();
 const [filter,choose]=useState("");
 const days=Array.from({length:15},(_,i)=>{const d=new Date(day+"T00:00");d.setDate(d.getDate()+i);return d});
 return <div className={box}><h3>{label("Room occupancy")} · {label("14 days")}</h3>
 <select aria-label={label("Room")} className="editorial-field" value={filter} onChange={e=>choose(e.target.value)}><option value="">{label("All")}</option>{rooms.map(r=><option key={r}>{r}</option>)}</select>
 <div className="overflow-x-auto"><table><thead><tr><th>{label("Room")}</th>{days.slice(0,14).map((d,i)=><th key={i} className="min-w-14 p-2">{d.getDate()}/{d.getMonth()+1}</th>)}</tr></thead><tbody>
 {rooms.filter(r=>!filter||filter===r).map(r=><tr key={r}><th className="sticky start-0 bg-white p-2">{r}</th>
 {days.slice(0,14).map((d,i)=>{const hits=slots.filter(s=>s.resource===r&&s.status!=="cancelled"&&overlaps(s.starts,s.ends,+d,+days[i+1]));
 return <td key={i} className={hits.length?"border bg-[#0B5C4C] p-2 text-center text-white":"border text-center"} title={hits.map(s=>s.status).join(", ")}>{hits.length||"–"}</td>})}</tr>)}
 </tbody></table></div><p>{label("Numbers count recorded sessions touching each day. Confirm availability before booking.")}</p></div>
}
type Facility={name:string;city:string;offers:number;accepted:number;lat:number|null;lon:number|null;checked:string|null};
type Data={health?:Record<string,number>;hospitals:Facility[];stages:{kind:string;cases:number}[];unquoted:number;alerts:number};
export function AdminReport({metrics}:{metrics:Record<string,number>}){
 const {t:label}=useLanguage();
 const [data,set]=useState<Data>(),[city,select]=useState(""),[query,ask]=useState(""),[stale,filter]=useState(false);
 const expired=(h:Facility)=>!h.checked||Date.parse(h.checked)<Date.now()-90*86400000;
 const facilities=data?.hospitals||[];
 const rows=facilities.filter(h=>(!city||h.city===city)&&(!stale||expired(h)||h.lat==null));
 const sum=(k:"offers"|"accepted")=>rows.reduce((n,h)=>n+Number(h[k]),0);
 const values:[RegExp,string,number][]=[
 [/refund/i,"Refunds USD",metrics.refunds/100],[/revenue|income|net/i,"Net recorded USD",(metrics.payments-metrics.refunds)/100],
 [/conversion/i,"Case conversion %",metrics.cases?Math.round(1000*metrics.accepted/metrics.cases)/10:0],
 [/without|unquoted/i,"Cases without verified offers",data?.unquoted||0],
 [/accept/i,"Accepted offers in selection",sum("accepted")],[/quote|offer/i,"Offers in selection",sum("offers")],[/hospitals|branches/i,"Branches in selection",rows.length]
 ];
 const result=values.find(([r])=>r.test(query));
 async function load(){try{set(await coordinate("insights"))}catch{notify("Could not load reports","error")}}
 function exportRows(){
 const csv=[["Hospital","City","Verified offers","Accepted","Checked"],...rows.map(h=>[h.name,h.city,h.offers,h.accepted,h.checked])].map(row=>row.map(v=>'"'+String(v??"").replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv"}));a.download="provider-report.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return <details className={box} onToggle={e=>{if(e.currentTarget.open)void load()}}><summary>{label("Conversion, bottlenecks and branch activity")}</summary>
 <button className={button} onClick={load}>{label("Refresh")}</button>
 {data&&<>
 {data.health&&<section className="rounded-2xl bg-[#F4F5F4] p-4">
 <h3>{label("Platform health")}</h3>
 <p>{label("Agent jobs")} · {data.health.running} {label("Running")} · {data.health.queued} {label("Queued")}</p>
 <p>{label("Last 24 hours")} · {label("Failed jobs")} {data.health.failedJobs} · {label("Push accepted")} {data.health.acceptedPush} · {label("Push failed")} {data.health.failedPush}</p>
 </section>}
 {["cases","quoted","accepted"].map(k=><div key={k} className="grid grid-cols-[8rem_1fr] items-center gap-2 capitalize">{label(k)} · {metrics[k]}<progress className="w-full accent-[#0B5C4C]" max={metrics.cases||1} value={metrics[k]}/></div>)}
 <p>{label("Without a verified offer")} · {data.unquoted}　{label("Open invitations")} · {data.alerts}</p>
 <div className="flex flex-wrap gap-3">{data.stages.map(s=><span key={s.kind} className="rounded-full bg-[#eff7f3] px-4 py-2">{label(s.kind)} · {s.cases}</span>)}</div>
 <details className="py-3"><summary>{label("Demand by mapped city")}</summary>
 <p>{label("Verified branch pins only. Select a bubble to filter offers.")}</p>
 <svg viewBox="0 0 360 330" className="mx-auto w-full max-w-md rounded-2xl bg-[#F4F5F4]" aria-label={label("Geographic distribution")}>
 {Array.from(new Set(facilities.filter(h=>h.lat!=null&&h.lon!=null&&h.city).map(h=>h.city))).map(n=>{
 const group=facilities.filter(h=>h.city===n&&h.lat!=null&&h.lon!=null);
 const x=20+10*(group.reduce((s,h)=>s+Number(h.lon),0)/group.length-67),y=315-10*(group.reduce((s,h)=>s+Number(h.lat),0)/group.length-6);
 const count=group.reduce((s,h)=>s+Number(h.offers),0);
 return <g key={n} role="button" tabIndex={0} aria-label={n+" "+count} onClick={()=>select(n)} onKeyDown={e=>{if(e.key==="Enter")select(n)}} className="cursor-pointer"><title>{n} · {count}</title>
 <circle cx={x} cy={y} r={Math.min(20,4+Math.sqrt(count))} fill={city===n?"#0B1F3A":"#0B5C4C"} opacity=".75"/>
 {city===n&&<text x={x} y={y-15} fontSize="10" textAnchor="middle">{n} · {count}</text>}</g>
 })}
 </svg></details>
 <label className="block">{label("Branch location")}<select className="editorial-field" value={city} onChange={e=>select(e.target.value)}><option value="">{label("All")}</option>{Array.from(new Set(facilities.map(h=>h.city).filter(Boolean))).sort().map(n=><option key={n}>{n}</option>)}</select></label>
 <label className="block"><input type="checkbox" checked={stale} onChange={e=>filter(e.target.checked)}/> {label("Missing coordinates or overdue review")}</label>
 <input className="editorial-field" placeholder={label("Ask about revenue, refunds, conversion, offers or hospitals")} value={query} onChange={e=>ask(e.target.value)}/>
 {query&&<p role="status">{result?label(result[1])+" · "+result[2].toLocaleString():label("Try a listed metric")}</p>}
 <p>{label("All-time totals. Location filters apply to offers and branches only.")}</p>
 <div className="max-h-80 overflow-auto print:max-h-none"><table className="w-full text-start"><thead><tr>{["Hospital","City","Offers","Accepted","Review"].map(k=><th key={k}>{label(k)}</th>)}</tr></thead><tbody>
 {rows.map((h,i)=><tr key={i} className="border-t"><td className="py-3">{h.name}</td><td>{h.city}</td><td>{h.offers}</td><td>{h.accepted}</td><td>{expired(h)?label("Due"):h.checked?.slice(0,10)} · {h.lat==null?label("Missing pin"):label("Mapped")}</td></tr>)}</tbody></table></div>
 <div className="flex flex-wrap gap-3 print:hidden"><button className={button} onClick={exportRows}>CSV</button><button className={button} onClick={()=>window.print()}>{label("Print / PDF")}</button></div>
 </>}</details>
}
