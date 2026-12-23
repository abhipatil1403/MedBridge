"use client";


import {RoomGrid} from "./ops-extension";
import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { useEffect, useState } from "react";
import { EditorialDialog } from "./editorial-dialog";
import { responseJson } from "@/lib/http-response";

const workflows: Record<string, [string, string, string[]]> = {
  Hospital: ["Hospital visit", "Clinic", ["Department", "Visit type"]],
  Accommodation: ["Room reservation", "Room", ["Room type", "Guests"]],
  Transport: ["Pickup", "Vehicle", ["Pickup", "Destination", "Driver"]],
  Interpretation: ["Interpretation session", "Interpreter", ["Languages", "Format"]],
  Rehabilitation: ["Recovery session", "Therapist", ["Programme", "Session goal"]],
  "Care coordination": ["Follow-up", "Coordinator", ["Programme", "Session goal"]],
  "Travel agent": ["Flight itinerary", "", ["From", "To", "Flight number"]],
  "Travel platform": ["Flight itinerary", "", ["From", "To", "Flight number"]],
};
type Slot = {
  id: string; starts: string; ends: string; status: string; resource?: string;
  order?: string; partner?: string; details?: Record<string, string>;
};
type Schedule = {
  sessions: Slot[]; resources?: {id: string; label: string; active: boolean}[];
  category?: string; linked?: boolean;
};
const call = (input: object) => fetch("/api/partners", {
  method: "POST", headers: {"Content-Type":"application/json"},
  body: JSON.stringify({action:"schedule", input}),
}).then(responseJson);
const display = (time: string) => new Date(time).toLocaleString("en-IN", {
  day:"numeric", month:"short", year:"numeric", hour:"numeric", minute:"2-digit",
});
const dayKey = (date: Date) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");

export function HospitalLink({ business, hospitals }: {
  business: string; hospitals: {id:string; name:string; city:string}[];
}) {
  const [message,setMessage] = useState("");
  const [saved,setSaved] = useState(false);
  return saved ? <FeedbackMessage tone="success">Hospital linked.</FeedbackMessage> : <form className="space-y-3" onSubmit={async event=>{
    event.preventDefault();
    const select=event.currentTarget.elements.namedItem("hospital") as HTMLSelectElement;
    if(!window.confirm("Link this business to "+select.selectedOptions[0].text+"? This grants its hospital portal access to visit scheduling.")) return;
    try { await call({action:"link",business,hospital:select.value}); setSaved(true); }
    catch(e) { setMessage((e as Error).message); }
  }}>
    <label><UiCopy value="Verified hospital affiliation"/>
      <select className="editorial-field" name="hospital" required defaultValue="">
        <option value="">Select after checking ownership</option>
        {hospitals.map(h=><option key={h.id} value={h.id}>{h.name} · {h.city} · {h.id.slice(0,8)}</option>)}
      </select>
    </label>
    <button className="editorial-button-outline"><UiCopy value="Link hospital"/></button>
    <FeedbackMessage role="status">{message}</FeedbackMessage>
  </form>;
}

export function ServiceSchedule({mode,order,role,active=true}:{
  mode: "hospital"|"inventory"|"read"; order?:string; role:string; active?:boolean;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [open,setOpen]=useState(false);
  const [data,setData]=useState<Schedule>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [nights,stay]=useState(1);
  const [day,setDay]=useState(()=>dayKey(new Date()));
  const [revision,setRevision]=useState(0);
  const title=mode==="hospital"?"Partner visit requests":mode==="inventory"?"Resources & availability":"Service schedule";
  useEffect(()=>{
    if(!open) return;
    let current=true;
    setData(undefined);
    setError("");
    call({action:mode,order}).then(result=>{if(current)setData(result);})
      .catch(e=>{if(current)setError(e.message);});
    return ()=>{current=false;};
  },[open,mode,order,revision]);
  async function change(input: Record<string,unknown>) {
    if(busy) return;
    setBusy(true); setNotice(""); setError("");
    try {
      await call({order,...input});
      setNotice("Changes saved.");
      setRevision(n=>n+1);
    } catch(e) { setError((e as Error).message); }
    finally {setBusy(false);}
  }
  const [label,unit,fields]=workflows[data?.category || ""] || [title,"",[]];
  const inventory=mode==="inventory";
  const resources=data?.resources || [];
  const slots=data?.sessions || [];
  const from=new Date(day+"T00:00");
  const until=new Date(from); until.setDate(from.getDate()+(data?.category==='Accommodation'?nights:1));
  const onDay=(s:Slot)=>new Date(s.starts)<until && new Date(s.ends)>from;
  const visible=inventory?slots.filter(onDay):slots;
  const isRecovery=["Rehabilitation","Care coordination"].includes(data?.category || "");
  const current=slots.filter(s=>s.status!=="cancelled");
  return <>
    <button type="button" className="editorial-button-outline" onClick={()=>{setNotice("");setOpen(true);}}>{title}</button>
    <EditorialDialog open={open} busy={busy} title={title} onClose={()=>setOpen(false)} widthClass="max-w-2xl">
      <div className="space-y-5 text-sm">
        {notice && <FeedbackMessage role="status">{notice}</FeedbackMessage>}
        {!data && !error && <p><UiCopy value="Loading schedule…"/></p>}
        {data && <>
          <p className="text-slate-600"><UiCopy value="Times in"/> {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
          {inventory&&data?.category==="Accommodation"&&<RoomGrid rooms={resources.filter(r=>r.active).map(r=>r.label)} day={day} slots={slots}/>}
          {inventory && <>
            <label className="block"><UiCopy value="Availability on"/>
              <input type="date" className="editorial-field" value={day} onChange={e=>setDay(e.target.value || dayKey(new Date()))}/>
            </label>
            {unit && <>
              <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{
                e.preventDefault();
                void change({action:"add",label:new FormData(e.currentTarget).get("label")});
              }}>
                <label className="grow">{unit} <UiCopy value="name or number"/>
                  <input required name="label" minLength={2} maxLength={90} className="editorial-field"/>
                </label>
                <button disabled={busy} className="editorial-button"><UiCopy value="Add"/> {unit.toLowerCase()}</button>
              </form>
              {data?.category==="Accommodation"&&<label>{uiLabel("Nights")}<input type="number" className="editorial-field" min={1} max={90} value={nights} onChange={e=>stay(Math.max(1,Math.min(90,Math.floor(+e.target.value))))}/></label>}
              <p className="text-[#0B5C4C]">{uiLabel("No scheduled conflicts")} · {resources.filter(r=>r.active&&!current.some(s=>onDay(s)&&s.resource===r.label)).map(r=>r.label).join(", ")||"—"}</p>
              {resources.map(r=><div key={r.id} className="flex items-center justify-between border-b py-2">
                <span>{r.label} · {!r.active?uiLabel("Paused"):current.some(s=>onDay(s)&&s.resource===r.label)?"Reserved times below":"Available"}</span>
                <button className="partner-text-link" disabled={busy} onClick={()=>change({action:"toggle",resource:r.id,active:!r.active})}>{r.active?uiLabel("Pause"):uiLabel("Activate")}</button>
              </div>)}
            </>}
            <a className="partner-text-link block" href="/workspace/services"><UiCopy value="Schedule an accepted booking →"/></a>
          </>}
          {isRecovery&&!inventory&&current.length>0&&<div className="rounded-2xl bg-[#f4f5f4] p-4">
            <progress className="w-full accent-[#0B5C4C]" aria-label={uiLabel("Attendance")} max={current.length} value={current.filter(s=>s.status==="completed").length}/>
            <p>{uiLabel("Past sessions without completion")} · {current.filter(s=>s.status!=="completed"&&Date.parse(s.ends)<Date.now()).length}</p>
            <p>{uiLabel("Next session")} · {current.filter(s=>s.status!=="completed"&&Date.parse(s.starts)>Date.now()).sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts)).map(s=>new Date(s.starts).toLocaleString())[0]||"—"}</p>
          </div>}
          {isRecovery && !inventory && current.length>0 && <p>{current.filter(s=>s.status==="completed").length} <UiCopy value="of"/> {current.length} <UiCopy value="sessions completed"/></p>}
          {!visible.length && <p><UiCopy value="No scheduled items"/>{inventory?" for this day":""}.</p>}
          {visible.map(s=>{
            const controls = mode==="hospital" ? (s.status==="hospital_review"?["approve","decline"]:[])
              : inventory || !active || ["cancelled","completed"].includes(s.status) ? []
              : role==="patient" ? (s.status==="proposed"?["confirm","cancel"]:["cancel"])
              : s.status==="confirmed" && Date.parse(s.ends)<=Date.now()?["complete","cancel"]:["cancel"];
            return <article key={s.id} className="rounded-2xl border border-slate-200 p-4 space-y-2">
              <strong>{s.partner || s.resource || label} · {s.status.replaceAll("_"," ")}</strong>
              <p>{display(s.starts)} – {display(s.ends)}</p>
              {Object.entries(s.details || {}).map(([key,value])=><p key={key} className="break-words">{key} · {value}</p>)}
              <div className="flex flex-wrap gap-3">{controls.map(action=>
                <button className="editorial-button-outline capitalize" disabled={busy} key={action} onClick={()=>{
                  if(["cancel","decline"].includes(action) && !window.confirm("Release this reservation?")) return;
                  void change({action,session:s.id,order:s.order || order});
                }}>{action}</button>)}</div>
            </article>;
          })}
          {mode==="read" && active && role==="local_partner" && (
            data.category==="Hospital" && !data.linked ? <p><UiCopy value="Ask an administrator to link your verified hospital first."/></p>
            : unit && !resources.some(r=>r.active) ? <a className="partner-text-link" href="/partner/services"><UiCopy value="Add a"/> {unit.toLowerCase()} in Resources & availability</a>
            : <form className="space-y-4" onSubmit={e=>{
              e.preventDefault();
              const f=new FormData(e.currentTarget);
              void change({action:"schedule",resource:f.get("resource"),
                starts:new Date(String(f.get("starts"))).toISOString(),
                ends:new Date(String(f.get("ends"))).toISOString(),
                details:Object.fromEntries(fields.map(field=>[field,f.get(field)]))});
            }}>
              <h3 className="text-xl font-medium"><UiCopy value="Add"/> {label.toLowerCase()}</h3>
              {unit && <label className="block">{unit}
                <select name="resource" className="editorial-field" required defaultValue="">
                  <option value="">Choose {unit.toLowerCase()}</option>
                  {resources.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </label>}
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(field=><label key={field}>{field}
                  <input className="editorial-field" name={field} required maxLength={140}/>
                </label>)}
                {["starts","ends"].map((name,i)=><label key={name}>{i?uiLabel("End"):uiLabel("Start")}
                  <input className="editorial-field" type="datetime-local" name={name} required/>
                </label>)}
              </div>
              <p><UiCopy value="Use scheduling details only. The patient sees this proposal. Hospital visits also go to the linked hospital for approval."/></p>
              <button className="editorial-button" disabled={busy}><UiCopy value="Propose"/> {label.toLowerCase()}</button>
            </form>)}
        </>}
        {error && <FeedbackMessage role="alert">{error}</FeedbackMessage>}
      </div>
    </EditorialDialog>
  </>;
}
