"use client";
import {useLanguage} from "@/context/language-context";
import {useEffect,useState,useCallback} from "react";
import {QRCodeSVG} from "qrcode.react";
import {useRouter} from "next/navigation";
import {coordinate} from "@/lib/coordination-client";
import {notify} from "./feedback";

const panel="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-sm";
const button="editorial-button-outline";
const date=(s:string)=>new Date(s).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST";
function error(){notify("Unavailable or changed. Check access, availability and the latest schedule.","error")}
function useRecords(op:string,id?:string){
 const [data,set]=useState<any>(null);
 const load=useCallback(async()=>{try{set(await coordinate(op,{id}))}catch{set(false)}},[id,op]);
 useEffect(()=>{void load()},[load]);
 return {data,load,set};
}
export function MoveSlot({id,previous}:{id:string;previous:string}){
 const [alternatives,suggest]=useState<string[]>([]);
 const [input,set]=useState(""),[verified,check]=useState(""),[busy,lock]=useState(false);
 const router=useRouter();
 async function act(){
  if(!input||busy)return;
  const commit=verified===input;
  if(commit&&!confirm("Move the procedure to "+input+" IST? The patient will be notified."))return;
  lock(true);
  try{
   const result=await coordinate(commit?"move":"check",{id,previous,start:new Date(input+":00+05:30").toISOString()});
   if(commit){notify("Procedure updated.","success");router.refresh()}
   else {suggest(result.alternatives||[]);check(result.available?input:"");notify(result.available?"Available at last check. Confirm to reserve.":"Room, team or case already booked.",result.available?"success":"error")}
  }catch{check("");error()}finally{lock(false)}
 }
 return <div className="flex flex-wrap items-end gap-2 py-3"><label>New start · IST<input className="editorial-field" type="datetime-local" disabled={busy} value={input} onChange={e=>{set(e.target.value);check("");suggest([])}}/></label>
 <button type="button" className={button} disabled={busy||!input} onClick={act}>{input&&verified===input?"Confirm move":"Check availability"}</button>
 {alternatives.length>0&&<div className="w-full space-y-2"><p>Other openings in the same room and team calendar · check before confirming</p>
 {alternatives.map(time=><button type="button" className="partner-text-link me-4" key={time} disabled={busy} onClick={()=>{set(new Date(Date.parse(time)+330*60000).toISOString().slice(0,16));check("");suggest([])}}>{date(time)}</button>)}</div>}</div>
}

export function Changes({caseId}:{caseId?:string}){
 const {t:tr}=useLanguage();
 const [chosen,choose]=useState<string[]>([]);
 const {data,load}=useRecords(caseId?"impact":"pending",caseId);
 const [busy,lock]=useState(false);
 const router=useRouter();
 if(data===false)return <button className={button} onClick={load}>Retry booking changes</button>;
 if(!data?.length)return null;
 async function decide(op:string,row:any){
  if(busy||!confirm(op+" booking change?"))return;
  lock(true);
  try{
   await coordinate(op,{id:caseId?(op==="request"?row.id:row.request):row.id,booking:row.booking,previous:row.original});
   await load();router.refresh();notify("Booking change recorded.","success");
  }catch{error();await load()}finally{lock(false)}
 }
 return <section className={panel}><h2 className="text-lg">Booking changes</h2>
 {caseId&&<p>Your procedure moved. Select only related bookings. Current times remain in effect until the partner approves.</p>}
 {caseId&&<div className="flex flex-wrap items-center gap-3">
 <button type="button" className="partner-text-link" onClick={()=>choose(data.filter((r:any)=>!r.state&&!r.blocked).map((r:any)=>r.id+":"+r.booking))}>{tr("Select available changes")}</button>
 <button type="button" className="partner-text-link" onClick={()=>{choose([]);void load()}}>{tr("Recheck schedules")}</button>
 </div>}
 {caseId&&<button className={button} disabled={busy||!chosen.length} onClick={async()=>{
 const rows=data.filter((r:any)=>!r.state&&!r.blocked&&chosen.includes(r.id+":"+r.booking));
 if(!rows.length||!confirm("Send "+rows.length+" booking requests for partner approval?"))return;
 lock(true);let sent=0;
 try{
 for(const row of rows){
 try{await coordinate("request",{id:row.id,booking:row.booking,previous:row.original});sent++}catch{continue}
 }
 choose([]);await load();router.refresh();notify(sent+" of "+rows.length+" requests sent. Review remaining bookings.",sent===rows.length?"success":"error");
 }finally{lock(false)}
 }}>Request selected changes · {chosen.length}</button>}
 {data.map((r:any)=><div key={r.id+(r.booking||"")} className="border-t pt-3 space-y-2">{caseId&&!r.state&&r.blocked&&<p className="text-amber-900">{tr("Schedule conflict. Contact the partner before changing this booking.")}</p>}{caseId&&!r.state&&!r.blocked&&<input type="checkbox" className="me-2" disabled={busy} aria-label={r.label} checked={chosen.includes(r.id+":"+r.booking)} onChange={e=>{const k=r.id+":"+r.booking;choose(e.target.checked?[...chosen,k]:chosen.filter(x=>x!==k))}}/>}<strong>{r.label}</strong>
 {caseId&&<p>Procedure · {date(r.before)} → {date(r.after)}</p>}
 <p>{r.state==="approved"?date(r.original):date(r.original)+" → "+date(r.suggestion||r.proposed)} · {r.state||"Proposed"}</p>
 {(caseId?(r.state==="pending"?["withdraw"]:r.state||r.blocked?[]:["request"]):["approve","decline"]).map(op=><button type="button" key={op} disabled={busy} className={button+" me-2 capitalize"} onClick={()=>decide(op,r)}>{op}</button>)}
 </div>)}</section>
}

export function PassportAccess({caseId}:{caseId:string}){
 const {data,set,load}=useRecords("passes",caseId);
 const [link,show]=useState(""),[busy,lock]=useState(false);
 async function change(pass?:string){
  if(busy||!confirm(pass?"Revoke this link immediately?":"Anyone signed in with this QR can view your accepted hospitals and upcoming procedure times for one hour. Create link?"))return;
  lock(true);
  try{
   const r=await coordinate(pass?"revoke":"share",{id:caseId,pass});
   set(pass?r:r.passes);show(pass?"":location.origin+"/care-pass#"+r.token);
   notify(pass?"Access revoked.":"Link created.","success");
  }catch{error()}finally{lock(false)}
 }
 return <details className={panel+" print:hidden"}><summary className="cursor-pointer font-medium text-[#0B5C4C]">Share care passport</summary>
 <p>Accepted hospital names and upcoming procedure times only. Anyone with this link and an active account can view them for one hour.</p>
 {data===false?<button onClick={load}>Retry</button>:<button className={button} disabled={busy||!data} onClick={()=>change()}>Create one-hour QR</button>}
 {link&&<div><QRCodeSVG size={208} marginSize={4} value={link}/><button className={button} onClick={()=>navigator.clipboard.writeText(link).then(()=>notify("Link copied.","success")).catch(error)}>Copy private link</button></div>}
 {data&&data.map((p:any)=><div className="flex flex-wrap items-center gap-3" key={p.id}>Expires {date(p.expires)} · {p.views} views <button disabled={busy} className={button} onClick={()=>change(p.id)}>Revoke</button></div>)}</details>
}
export function SharedPass(){
 const [view,set]=useState<any>(null);
 useEffect(()=>{
  const token=location.hash.slice(1);
  let active=true,timer:number;
  let refresh=false;
  const load=async()=>{
   try{const data=await coordinate("view",{token,refresh});refresh=true;if(active){set(data);timer=window.setTimeout(load,Math.min(30000,Math.max(500,Date.parse(data.expires)-Date.now())))}}
   catch{if(active)set(false)}
  };
  void load();return ()=>{active=false;clearTimeout(timer)}
 },[]);
 return <main className="mx-auto max-w-xl p-6"><section className={panel}><h1 className="text-xl">Shared care passport</h1>
 {view===null?"Checking access…":!view?<p>Link expired, revoked or unavailable. <a className="underline" href="/login">Sign in</a> and scan again.</p>:<>
 {view.hospitals?.map((name:string)=><p key={name}>{name}</p>)}{view.schedule?.map((time:string)=><p key={time}>Procedure · {date(time)}</p>)}<small>Expires {date(view.expires)}</small></>}</section></main>
}
