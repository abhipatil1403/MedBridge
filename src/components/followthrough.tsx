"use client";
import {useState,type ReactNode} from "react";
import {coordinate} from "@/lib/coordination-client";
import {useLanguage} from "@/context/language-context";
import {notify} from "./feedback";

const panel="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-[#475569]";
const button="editorial-button-outline",link="partner-text-link",field="editorial-field";
type Run=(action:string,args:Record<string,unknown>,message:string)=>Promise<boolean>;
function Tool({op,title,id,children}:{op:string;title:string;id?:string;children:(data:any,run:Run)=>ReactNode}){
 const {t:tr}=useLanguage();
 const [data,set]=useState<any>(),[busy,lock]=useState(false);
 async function run(action=op,args:Record<string,unknown>={},message=""){
 if(busy||message&&!window.confirm(tr(message)))return false;
 lock(true);
 try{
 const next=await coordinate(action,{id,...args});
 set(next);if(message)notify(tr("Changes saved."),"success");return true;
 }catch{set(undefined);notify(tr("Unavailable or changed. Refresh before retrying."),"error");return false}
 finally{lock(false)}
 }
 return <details className={panel} onToggle={e=>{if(e.currentTarget.open)void run();else set(undefined)}}>
 <summary className="cursor-pointer font-medium text-[#0B1F3A]">{tr(title)}</summary>
 <fieldset disabled={busy} className="min-w-0 space-y-3"><button type="button" className={link} onClick={()=>run()}>{tr(busy?"Loading…":"Refresh")}</button>
 {data&&children(data,run)}</fieldset></details>
}

export function Devices(){
 const {t:tr}=useLanguage();
 return <Tool op="devices" title="Recent MedBridge sessions">{(rows,run)=><>
 <p>{tr("Seen in the last 90 days. Blocking stops access to protected workspace and assistant routes. Use global sign-out to revoke refresh sessions.")}</p>
 {rows.map((r:any)=><div className="flex flex-wrap items-center justify-between gap-3 border-t py-3" key={r.id}>
 <span>{r.platform} · {new Date(r.seen).toLocaleString()}</span>
 {r.current?<strong>{tr("This session")}</strong>:<button type="button" className={button} onClick={()=>run("blockDevice",{id:r.id},"Block this MedBridge session?")}>{tr("Block")}</button>}</div>)}</>}</Tool>
}

type Bed={label:string;allocation:string|null;unavailable:boolean};
function Layout({beds,data,run,select}:{beds:Bed[];data:any;run:Run;select:(label:string)=>void}){
 const {t:tr}=useLanguage();
 const [positions,change]=useState<Record<string,number>>(data.positions);
 const [selected,pick]=useState(""),[editing,edit]=useState(false);
 const sorted=[...beds].sort((a,b)=>(positions[a.label]??Infinity)-(positions[b.label]??Infinity));
 function handle(b:Bed){
 if(!editing){select(b.label);return}
 if(!selected){pick(b.label);return}
 const labels=sorted.map(x=>x.label);
 const i=labels.indexOf(selected),j=labels.indexOf(b.label);
 if(i>=0&&j>=0){[labels[i],labels[j]]=[labels[j],labels[i]];change(Object.fromEntries(labels.map((v,n)=>[v,n])))}
 pick("");
 }
 return <><p>{tr("Verified offers sent")} · {data.offers}　{tr("Appointments in the next 24 hours")} · {data.appointments}</p>
 <button type="button" className={link} onClick={()=>{edit(!editing);pick("");change(data.positions)}}>{tr(editing?"Cancel edit":"Edit bed layout")}</button>
 {editing&&<p>{tr("Select two beds to exchange their positions. Assignments stay unchanged.")}</p>}
 <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{sorted.map(b=><button key={b.label} type="button" aria-pressed={selected===b.label} className={"rounded-xl border p-3 text-start break-words aria-pressed:ring-2 aria-pressed:ring-[#0B5C4C] "+(b.unavailable?"bg-amber-50":b.allocation?"bg-slate-100":"bg-[#eff7f3]")} onClick={()=>handle(b)}>{b.label}<br/>{tr(b.unavailable?"Maintenance":b.allocation?"Occupied":"Available")}</button>)}</div>
 {editing&&<button type="button" disabled={!!selected} className={button} onClick={async()=>{if(await run("place",{positions,version:data.version},"Save this layout for your hospital?"))edit(false)}}>{tr("Save")}</button>}</>
}
export function Ward({beds,select}:{beds:Bed[];select:(label:string)=>void}){
 return <Tool op="floor" title="Hospital activity and bed layout">{(data,run)=><Layout key={data.version||"first"} beds={beds} data={data} run={run} select={select}/>}</Tool>
}
export function Receipt({id,patient}:{id:string;patient:boolean}){
 const {t:tr}=useLanguage();
 return <Tool op="receipt" id={id} title="Service receipt">{(v,run)=>v.state?<p>{tr(v.state)} · {new Date(v.at).toLocaleString()}</p>:patient?<div className="flex flex-wrap gap-2">
 {["received","disputed"].map(outcome=><button className={button} type="button" key={outcome} onClick={()=>run("attest",{outcome},outcome==="received"?"Confirm you received the service? This response is final.":"Record a service dispute and notify the partner?")}>{tr(outcome==="received"?"Confirm receipt":"Dispute service")}</button>)}</div>:<p>{tr("Awaiting patient confirmation")}</p>}</Tool>
}
export function Replacements({id}:{id:string}){
 const {t:tr}=useLanguage();
 return <Tool op="replacements" id={id} title="Alternative providers">{rows=><>
 <p>{tr(rows.length?"Same service category. Confirm availability separately. Existing orders stay unchanged.":"No other approved listings in this category.")}</p>
 {rows.map((r:any)=><a className="block border-t py-2 text-[#0B5C4C]" key={r.id} href={"/partner-with-us?service="+r.id+"&units=1#partner-services"}>{r.title} · {r.city} · {r.currency} {r.price??"—"} / {r.price_unit}</a>)}</>}</Tool>
}
function History({rows}:{rows:any[]}){
 const [position,move]=useState(0);
 const {t:tr}=useLanguage();
 if(!rows.length)return <p>{tr("No recorded events")}</p>;
 const index=Math.min(position,rows.length-1);
 return <><input type="range" className="w-full accent-[#0B5C4C]" aria-label={tr("Case events")} min={0} max={rows.length-1} value={index} onChange={e=>move(+e.target.value)}/>
 <p aria-live="polite">{index+1} / {rows.length} · {new Date(rows[index].at).toLocaleString()} · {rows[index].event} · {rows[index].responsible||"—"}</p>
 <div className="flex gap-4"><button type="button" className={link} disabled={!index} onClick={()=>move(index-1)}>{tr("Previous")}</button>
 <button type="button" className={link} disabled={index===rows.length-1} onClick={()=>move(index+1)}>{tr("Next")}</button></div></>
}
export function CaseReplay({id}:{id:string}){
 return <Tool op="replay" id={id} title="Replay recorded case events">{rows=><History rows={rows}/>}</Tool>
}
export function Monitor(){
 const {t:tr}=useLanguage();
 return <Tool op="monitor" title="Partner performance, reviews and reconciliation">{(data,run)=><>
 <div className="max-h-72 overflow-auto"><table className="w-full text-start"><thead><tr>{["Partner","Orders","Completed","Cancelled or declined","Disputed receipts","Open over 48h"].map(k=><th key={k} className="p-2">{tr(k)}</th>)}</tr></thead>
 <tbody>{data.partners.map((r:any,i:number)=><tr key={i} className="border-t">{[r.name,r.orders,r.completed,r.cancelled,r.disputed,r.waiting].map((v,j)=><td className="p-2" key={j}>{v}</td>)}</tr>)}</tbody></table></div>
 <details><summary>{tr("Agent reviews by month")}</summary>
 {data.reviews.length===0&&<p>{tr("No review decisions in the last year")}</p>}
 {data.reviews.map((r:any)=><p className="border-t py-2" key={r.period+r.agent_id}>{r.period} · {r.agent_id} · {r.rejected} / {r.reviewed} {tr("rejected")}</p>)}</details>
 <h3>{tr("Commission reconciliation")} · USD</h3><p>{tr("Record accounting corrections only. No funds move. Use a unique reference without personal details.")}</p>
 {!data.ledger.length&&<p>{tr("No recorded commissions")}</p>}
 {data.ledger.map((r:any)=><form key={r.period+"-"+r.adjustments} className="flex flex-wrap items-end gap-3 border-t pt-3" onSubmit={async e=>{
 e.preventDefault();const form=new FormData(e.currentTarget);const delta=Math.round(Number(form.get("amount"))*100);
 if(!delta)return;
 await run("reconcile",{period:r.period,reference:form.get("reference"),balance:r.balance,delta},"Record correction for "+r.period+" · USD "+(delta/100).toFixed(2)+"?");
 }}>
 <p>{r.period} · {(r.amount/100).toFixed(2)} → {(r.balance/100).toFixed(2)} · {r.adjustments} {tr("adjustments")}</p>
 <label>{tr("Signed adjustment")}<input required type="number" step="0.01" name="amount" className={field}/></label>
 <label>{tr("Reference")}<input required pattern={"[A-Za-z0-9_\\-]{4,60}"} name="reference" className={field}/></label>
 <button className={button}>{tr("Record")}</button></form>)}</>}</Tool>
}
