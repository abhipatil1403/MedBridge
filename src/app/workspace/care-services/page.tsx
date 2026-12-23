import {UiCopy} from "@/components/ui-copy";
import {DriverLedger,DriverTime} from "@/components/driver-ledger";
import {DispatchControls,type Transfer} from "@/components/dispatch-controls";
import {CapacityBoard} from "@/components/capacity-board";
import {guideFreshnessLabel} from "@/lib/operations-metrics";
import {SpecialistStatement,ProviderReviews} from "@/components/extensions";
import {CareRecords} from "@/components/care-records";
import {CareCalendar} from "@/components/care-calendar";
import {TranslatedText} from "@/components/translated-text";
import {getActor} from "@/lib/workflow";
import {redirect} from "next/navigation";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {PortalShell,type PortalRole} from "@/components/portal-shell";
import {OperationForm as Form,PrintReport} from "@/components/operation-form";
import {PushChoices,PushPreferences} from "@/components/push-preferences";
import {RehabChart} from "@/components/rehab-chart";
import {summarizeRehabProgramme,vehicleExpiryStatus,parseSettlementNote} from "@/lib/operations-metrics";
import {evaluateRehabAlert} from "@/lib/rehab-library";

async function rows(query:PromiseLike<{data:any;error:any}>):Promise<any[]>{
 const {data,error}=await query;
 if(error)throw Error("Unable to load operations. Check the operations migration.");
 return data||[];
}
const box="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 break-words";
const metric="rounded-2xl border border-slate-200 bg-[#FAFAF9] p-4";
const pill="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium";
export default async function Operations(){
 const a=await getActor();
 if(!a?.is_active||!["admin","patient","doctor","provider_owner","local_partner","coordinator","case_manager","compliance_reviewer"].includes(a.role))redirect("/profile");
 const patient=a.role==="patient",doctor=a.role==="doctor",hospital=a.role==="provider_owner",partner=a.role==="local_partner",admin=a.role==="admin";
 const today=new Date().toISOString().slice(0,10);
 let work=db.from("mb_work").select("*").order("created_at",{ascending:false});
 if(admin)work=work.in("kind",["vehicle","invoice","guide"]);
 else if(doctor)work=work.or("author.eq."+a.id+",recipient.eq."+a.id+",and(kind.eq.guide,state.eq.pending)");
 else if(hospital&&a.affiliated_hospital_id)work=work.eq("hospital",a.affiliated_hospital_id).eq("kind","bed");
 else work=work.or("author.eq."+a.id+",recipient.eq."+a.id);
 const [choices,delivery]=await Promise.all([
   db.from("mb_push_choices").select("muted").eq("owner_id",a.id).maybeSingle(),
   db.from("mb_push_log").select("outcome,happened_at").eq("owner_id",a.id).order("happened_at",{ascending:false}).limit(20)
 ]);
 const [items,visits,events,trips,completedTrips,vehicles,codes,settlements,requests,retries]=await Promise.all([
   rows(work),
   doctor&&a.affiliated_doctor_id?rows(db.from("teleconsultations").select("id,starts_at,patient:user_profiles!patient_id(full_name)").eq("doctor_id",a.affiliated_doctor_id).eq("status","completed").order("starts_at",{ascending:false})):[],
   hospital&&a.affiliated_hospital_id?rows(db.from("journey_events").select("id,case_id,kind,note,occurs_at,cases(case_number)").eq("hospital_id",a.affiliated_hospital_id).order("created_at",{ascending:false})):[],
   partner?rows(db.from("logistics_tasks").select("id,city,status,scheduled_at,task_type").eq("partner_id",a.id).in("task_type",["airport_pickup","hospital_transfer"]).in("status",["assigned","delayed","en_route"])):[],
   partner?rows(db.from("logistics_tasks").select("id,city,status,scheduled_at,task_type").eq("partner_id",a.id).in("task_type",["airport_pickup","hospital_transfer"]).eq("status","completed").order("scheduled_at",{ascending:false}).limit(20)):[],
   partner?rows(db.from("partner_businesses").select("id").eq("owner_id",a.id).eq("status","approved").eq("service_type","Transport")):[],
   patient?rows(db.from("mb_pickup").select("task,code,expires,verified_at,mb_work(label,note)").eq("patient",a.id)):
   partner?rows(db.from("mb_pickup").select("task,expires,verified_at,tries").eq("driver",a.id)):[],
   admin?rows(db.from("care_entries").select("id,source_id,details").eq("category","settlement")):[],
   admin?rows(db.from("mb_requests").select("id,sender,body").eq("kind","account closure").eq("state","open").like("body","[Delete sign-in confirmed] %")):[],
   admin?rows(db.from("mb_privacy").select("request,subject").eq("state","approved")):[]
 ]);
 const capacity=hospital&&a.affiliated_hospital_id?await db.rpc("mb_capacity",{actor:a.id,p:{op:"list"}}):null;
 const admissions=events.filter((e,i)=>events.findIndex(v=>v.case_id===e.case_id)===i&&["scheduled","admitted","treatment"].includes(e.kind)).map(e=>({id:e.case_id,stage:e.kind,at:e.occurs_at,label:e.cases?.case_number||e.case_id}));
 const programmes=items.filter(i=>i.kind==="programme");
 const assessments=items.filter(i=>i.kind==="assessment");
 const active=items.filter(i=>i.state==="active"&&i.kind==="bed");
 const releasedBeds=items.filter(i=>i.state==="released"&&i.kind==="bed");
 const eligibleAdmissions=events.filter((e,i)=>events.findIndex(v=>v.case_id===e.case_id)===i&&["scheduled","admitted","treatment"].includes(e.kind)&&!active.some(w=>w.source===e.case_id));
 const ledger=partner?await db.rpc("mb_dispatch",{actor:a.id,p:{action:"ledger"}}):null;
 const dispatch=partner?await db.rpc("mb_dispatch",{actor:a.id,p:{action:"list"}}):null;
 const approved=items.filter(i=>i.kind==="vehicle"&&i.state==="approved"&&i.due>=today);
 const expiringVehicles=approved.filter(v=>vehicleExpiryStatus(v.due,today).status==="expiring_soon");
 const staleGuides=items.filter(w=>w.kind==="guide"&&w.state==="approved"&&(!w.decided_at||guideFreshnessLabel(w.decided_at,today).stale));
 const pendingReviews=items.filter(i=>i.kind==="guide"&&i.state==="pending"&&i.author!==a.id);
 const pendingVehicles=items.filter(i=>i.kind==="vehicle"&&i.state==="pending");
 const pendingSettlements=settlements.filter(e=>!items.some(w=>w.kind==="invoice"&&w.source===e.id));
 const reconciledStatements=items.filter(i=>i.kind==="invoice");
 const summaryCards:{label:string;value:number}[]=[
   ...(patient?[
     {label:"Active programmes",value:programmes.filter(p=>p.state==="active").length},
     {label:"Assessments logged",value:assessments.length},
     {label:"Pickup checks",value:codes.length},
   ]:[]),
   ...(doctor?[
     {label:"Completed visits",value:visits.length},
     {label:"Active programmes",value:programmes.filter(p=>p.state==="active").length},
     {label:"Guides awaiting review",value:pendingReviews.length},
   ]:[]),
   ...(hospital?[
     {label:"Active beds",value:active.length},
     {label:"Awaiting bed",value:eligibleAdmissions.length},
     {label:"Released beds",value:releasedBeds.length},
   ]:[]),
   ...(partner?[
     {label:"Open assignments",value:trips.length},
     {label:"Approved vehicles",value:approved.length},
     {label:"Expiring within 30 days",value:expiringVehicles.length},
     {label:"Completed trips",value:completedTrips.length},
   ]:[]),
   ...(admin?[
     {label:"Pending vehicles",value:pendingVehicles.length},
     {label:"Pending reconciliations",value:pendingSettlements.length},
     {label:"Reconciled statements",value:reconciledStatements.length},
     {label:"Pending closures",value:requests.length+retries.length},
   ]:[]),
 ];
 return <PortalShell role={(a.role==="case_manager"?"coordinator":a.role) as PortalRole} title="Care operations">
  <div className="space-y-5 text-sm">
   <div className="print:hidden"><PushPreferences/>
     {choices.error||delivery.error?<p><UiCopy value="Notification history unavailable."/></p>:<PushChoices key={a.id} initial={choices.data?.muted||[]} history={delivery.data||[]}/>}</div>
   {(admin||doctor)&&<SpecialistStatement admin={admin}/>}
   {admin&&<ProviderReviews/>}
   {!!summaryCards.length&&<section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden" aria-label="Operational summary">
     {summaryCards.map(card=><div key={card.label} className={metric}>
       <p className="text-xs text-[#475569]"><TranslatedText text={card.label}/></p>
       <p className="mt-1 text-2xl font-medium tracking-tight text-[#0B1F3A]">{card.value}</p>
     </div>)}
   </section>}
   {patient&&codes.map(p=><article key={p.task} className={box}>
     <h2 className="text-lg font-medium text-[#0B1F3A]"><UiCopy value="Pickup ·"/> {p.mb_work?.label}</h2>
     <p className="text-[#475569]"><UiCopy value="Only share this code after checking the vehicle and meeting the assigned driver."/></p>
     <strong className="text-[#0B5C4C]">{p.verified_at?"Verified":p.code&&Date.parse(p.expires)>Date.now()?p.code+" · expires "+new Date(p.expires).toUTCString():"Ask the driver for a new code"}</strong>
   </article>)}
   {partner&&(vehicles.length>0||ledger?.data?.fees?.length>0||ledger?.data?.shifts?.length>0)&&<DriverLedger owner canOffer={vehicles.length>0} ledger={ledger?.data??null}/>}
   {partner&&<section className={box}>
     <h2 className="text-xl font-medium text-[#0B1F3A]"><TranslatedText text="Driver assignments"/></h2>
     {vehicles.length>0&&<Form kind="vehicle"/>}
     {!trips.length&&<p className="text-[#475569]"><UiCopy value="No open transfers assigned to your account."/></p>}
     {trips.length>0&&<CareCalendar title="Transfers" entries={trips.map(v=>({id:v.id,at:v.scheduled_at,title:v.city+" · "+v.task_type.replaceAll("_"," "),status:v.status}))}/>}
     {trips.length>0&&<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{["Unassigned","Assigned","En route","Delayed"].map(stage=><section className="space-y-2 rounded-2xl border p-4" key={stage}><strong><UiCopy value={stage}/></strong>
      {trips.filter(v=>(v.status==="delayed"?"Delayed":v.status==="en_route"?"En route":(dispatch?.data as Transfer[]|null)?.some(t=>t.id===v.id)?"Assigned":"Unassigned")===stage).map(v=><a className="block rounded-xl bg-[#eff7f3] p-3 text-sm" key={v.id} href={"#dispatch-"+v.id}>{v.city} · {v.scheduled_at&&<DriverTime iso={v.scheduled_at}/>}</a>)}</section>)}</div>}
     {trips.map(v=>{
       const check=codes.find(c=>c.task===v.id);
       const assignment=(dispatch?.data as Transfer[]|null)?.find(trip=>trip.id===v.id);
       return <article id={"dispatch-"+v.id} key={v.id} className="scroll-mt-24 border-t pt-4">
         <strong>{v.city} · <TranslatedText text={v.task_type==="airport_pickup"?"Airport pickup":"Hospital transfer"}/> · {v.scheduled_at?<DriverTime iso={v.scheduled_at}/>:<TranslatedText text="Time pending"/>} · <TranslatedText text={v.status==="assigned"?"Assigned":v.status==="delayed"?"Delayed":"En route"}/></strong>
         {dispatch?.error?<p role="alert"><UiCopy value="Driver assignment unavailable. Check the dispatch migration."/></p>:
           (assignment||(!check&&approved.length>0&&v.status!=="en_route"))&&<DispatchControls slot={v.scheduled_at} shifts={ledger?.data?.shifts} task={v.id} trip={assignment} vehicles={approved}/>}
         {assignment?null:v.status!=="en_route"?<Form kind="en_route" source={v.id}/>:<>
           {check?.verified_at||(!check&&!approved.length)?<Form kind="completed" source={v.id}/>:check&&Date.parse(check.expires)>Date.now()?
            <Form kind="verify" source={v.id}/>:<Form kind="pickup" source={v.id} vehicles={approved}/>}
           <Form kind="delayed" source={v.id}/>
         </>}
       </article>;
     })}
     {!!completedTrips.length&&<details className="border-t pt-3">
       <summary className="cursor-pointer font-medium text-[#0B5C4C]"><UiCopy value="Completed trip history ("/>{completedTrips.length})</summary>
       <div className="mt-2 space-y-2">{completedTrips.map(t=><p key={t.id} className="border-t pt-2 text-[#475569]">
         {t.city} · {t.task_type.replaceAll("_"," ")} · {t.scheduled_at||"Date not set"} <UiCopy value="· Completed"/>
       </p>)}</div>
     </details>}
   </section>}
   {hospital&&<section className={box}>
     <h2 className="text-xl font-medium text-[#0B1F3A]"><TranslatedText text="Ward allocations"/></h2>
     <p className="text-[#475569]"><UiCopy value="Use a unique ward and bed identifier. Discharge releases the allocation."/></p>
     {capacity?.data?<CapacityBoard beds={capacity.data.beds} slots={capacity.data.slots} admissions={admissions}/>:<p role="alert"><UiCopy value="Capacity board unavailable. Check the capacity migration and hospital assignment."/></p>}
     {active.length>0&&<div className="grid gap-3 sm:grid-cols-2">
       {[...new Set(active.map(b=>String(b.note||"Unspecified").split(" / ")[0].trim()))].map(name=>{
         const beds=active.filter(b=>String(b.note||"Unspecified").split(" / ")[0].trim()===name);
         return <details key={name} className="rounded-2xl border p-4 break-words"><summary className="cursor-pointer">{name} · {beds.length}</summary>
           {beds.map(b=><p className="pt-2" key={b.id}>{b.label} · {b.note}</p>)}</details>;
       })}
     </div>}
     <details><summary className="cursor-pointer font-medium text-[#0B5C4C]"><UiCopy value="Allocation history"/></summary>
     <div className="grid gap-3 md:grid-cols-2 text-xs">
       <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 space-y-1.5">
         <strong className="text-[#0B5C4C]"><UiCopy value="Active bed census ("/>{active.length})</strong>
         {!active.length&&<p className="text-[#475569]"><UiCopy value="No beds currently allocated."/></p>}
         {active.map(b=><p key={b.id} className="border-t pt-1.5 text-[#0B1F3A]"><strong>{b.label}</strong> · {b.note}</p>)}
       </div>
       <div className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3 space-y-1.5">
         <strong className="text-[#0B1F3A]"><UiCopy value="Released beds ("/>{releasedBeds.length})</strong>
         {!releasedBeds.length&&<p className="text-[#475569]"><UiCopy value="No released allocations yet."/></p>}
         {releasedBeds.slice(0,8).map(b=><p key={b.id} className="border-t pt-1.5 text-[#475569]">{b.label} · {b.note}</p>)}
       </div>
     </div>
     </details>
     {!eligibleAdmissions.length&&<p className="text-[#475569]"><UiCopy value="No scheduled or active admissions currently awaiting a bed assignment."/></p>}
     {eligibleAdmissions.map(e=>
       <details key={e.case_id} className="border-t pt-3"><summary className="cursor-pointer font-medium">{e.cases?.case_number||e.case_id} · {e.kind}</summary><Form kind="bed" source={e.case_id}/></details>)}
     {(()=>{
       const scheduledEvents=events.filter(e=>e.occurs_at&&["scheduled","follow_up"].includes(e.kind)).sort((x,y)=>String(x.occurs_at).localeCompare(String(y.occurs_at))).slice(0,20);
       return <div className="border-t pt-4 space-y-2">
         <h3 className="text-base font-medium text-[#0B1F3A]">Upcoming hospital procedure &amp; follow-up calendar</h3>
         {!scheduledEvents.length?<p className="text-xs text-[#475569]"><UiCopy value="No dated admission or follow-up events scheduled yet."/></p>:
         <ul className="divide-y divide-slate-100 text-xs">
           {scheduledEvents.map(ev=><li key={ev.id||ev.case_id+ev.occurs_at} className="flex flex-wrap items-center justify-between gap-2 py-2">
             <div><strong className="text-[#0B1F3A]">{ev.cases?.case_number||ev.case_id} · {ev.kind.replaceAll("_"," ")}</strong><p className="text-[#475569]">{ev.note}</p></div>
             <span className="rounded-full border border-[#0B5C4C]/30 bg-[#eff7f3] px-2.5 py-0.5 text-[#0B5C4C]">{new Date(ev.occurs_at).toLocaleString("en-GB",{timeZone:"UTC"})} UTC</span>
           </li>)}
         </ul>}
       </div>;
     })()}
   </section>}
   {doctor&&<section className={box}>
    <h2 className="text-xl font-medium text-[#0B1F3A]">Clinical queue &amp; guides</h2>
    <details className="border-t pt-3"><summary className="cursor-pointer font-medium text-[#0B5C4C]"><UiCopy value="Write a public condition guide"/></summary>
      <p className="text-[#475569]"><UiCopy value="Use public information only. A second doctor must review the text and source before publication."/></p><Form kind="guide"/>
    </details>
    {!visits.length&&<p className="text-[#475569]"><UiCopy value="No completed consultations available for rehabilitation assignment yet."/></p>}
    {visits.map(v=><details key={v.id} className="border-t pt-3"><summary className="cursor-pointer">{v.patient?.full_name} · {v.starts_at} <UiCopy value="· Rehabilitation"/></summary>
      <Form kind="programme" source={v.id}/></details>)}
   </section>}
   {programmes.map(p=>{
     const scores=assessments.filter(s=>s.source===p.id);
     const stats=summarizeRehabProgramme(scores,p.due,p.state,today);
     const latestEntry=[...scores].sort((x,y)=>String(y.due||"").localeCompare(String(x.due||"")))[0];
     const alert=latestEntry?evaluateRehabAlert(latestEntry.label,p.note):null;
     return <article className={box} key={p.id}>
       <div className="flex flex-wrap items-center justify-between gap-2">
         <h2 className="text-xl font-medium text-[#0B1F3A]">{p.label} · {p.state}</h2>
         <div className="flex flex-wrap gap-2">
           {alert?.triggered&&<span className={`${pill} border-red-300 bg-red-50 text-red-900`}><UiCopy value="Threshold alert"/></span>}
           {stats.overdue&&<span className={`${pill} border-amber-300 bg-amber-50 text-amber-900`}><UiCopy value="Review overdue"/></span>}
         </div>
       </div>
       {(doctor||patient)&&<CareRecords scope="rehab" source={p.id} label={p.label}/>}
       <CareCalendar title="Recovery calendar" entries={[...scores.map(s=>({id:s.id,at:s.due,title:"Check-in",status:s.label})),...(p.due?[{id:p.id,at:p.due,title:"Programme review",status:p.state}]:[])]}/>
       {alert?.triggered&&<p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900"><UiCopy value="Review flagged ·"/> {alert.reasons.join(" · ")}</p>}
       <p className="text-[#475569]">{visits.find(v=>v.id===p.source)?.patient?.full_name} <UiCopy value="· Review"/> {p.due} · {stats.count} {stats.count===1?"entry":"entries"}</p>
       {stats.count>0&&<p className="rounded-xl bg-[#F4F5F4] px-3 py-2 text-xs text-[#0B1F3A]">
         <UiCopy value="Self-reported summary · Average pain"/> {stats.avgPain}/10 · Average mobility {stats.avgMobility}/10 · Latest {stats.latestPain}/10 pain, {stats.latestMobility}/10 mobility
       </p>}
       {stats.count>0&&<RehabChart title={p.label} entries={scores}/>}
       <p className="whitespace-pre-wrap">{p.note}</p>
       {patient&&p.state==="active"&&!scores.some(s=>s.due===today)&&<Form kind="assessment" source={p.id}/>}
       {doctor&&p.state==="active"&&<Form kind="complete" source={p.id}/>}
       {scores.map(s=>{const [pain,mobility]=s.label.split("/");return <div key={s.id} className="border-t py-2">
         <p>{s.due} · {s.note}</p>
         <label><UiCopy value="Pain"/> {pain}/10 <progress max={10} value={pain}/></label>{" "}
         <label><UiCopy value="Mobility"/> {mobility}/10 <progress max={10} value={mobility}/></label>
       </div>;})}
     </article>;
   })}
   {admin&&staleGuides.length>0&&<section className={box}>
     <h2 className="text-xl font-medium"><UiCopy value="Clinical guides due for review ·"/> {staleGuides.length}</h2>
     <p><UiCopy value="Review date missing or older than 180 days. Ask a clinician to review before replacing a guide."/></p>
     {staleGuides.map(g=><a key={g.id} href={"#work-"+g.id} className="block text-[#0B5C4C] underline">{g.label} · {g.decided_at?.slice(0,10)||"Undated"}</a>)}
   </section>}
   {admin&&<section className={box}>
    <h2 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Reconciliation and privacy"/></h2>
    {pendingSettlements.map(e=><details key={e.id} className="border-t pt-3">
     <summary className="cursor-pointer"><UiCopy value="Match external payment ·"/> {e.source_id} · {e.details.Currency}</summary><Form kind="invoice" source={e.id}/></details>)}
    {requests.map(r=><details key={r.id} className="border-t pt-3"><summary className="cursor-pointer"><UiCopy value="Delete sign-in ·"/> {r.sender}</summary><p>{r.body}</p><Form kind="closure" source={r.id}/></details>)}
    {retries.map(r=><article key={r.request} className="border-t pt-3">{r.subject}<Form kind="retry" source={r.request}/></article>)}
    {!pendingSettlements.length&&!requests.length&&!retries.length&&<p className="text-[#475569]"><UiCopy value="No pending reconciliations or account removal approvals."/></p>}
   </section>}
   {items.filter(i=>!["programme","assessment"].includes(i.kind)).map(w=>{
     const expiry=w.kind==="vehicle"&&w.state==="approved"?vehicleExpiryStatus(w.due,today):null;
     const settlement=w.kind==="invoice"?parseSettlementNote(w.note):null;
     return <article className={box} id={"work-"+w.id} key={w.id}>
       <div className="flex flex-wrap items-center justify-between gap-2">
         <strong className="text-[#0B1F3A]">{w.kind} · {w.label} · {w.state}</strong>
         {expiry?.status==="expired"&&<span className={`${pill} border-red-300 bg-red-50 text-red-900`}><UiCopy value="Expired — renew before verification"/></span>}
         {expiry?.status==="expiring_soon"&&<span className={`${pill} border-amber-300 bg-amber-50 text-amber-900`}><UiCopy value="Expiring in"/> {expiry.daysRemaining}d</span>}
         {expiry?.status==="valid"&&<span className={`${pill} border-[#0B5C4C]/30 bg-[#eff7f3] text-[#0B5C4C]`}><UiCopy value="Valid"/></span>}
       </div>
       {settlement?<div className="overflow-x-auto rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
         <table className="w-full text-left text-xs">
           <thead><tr className="text-[#475569]"><th className="py-1 pr-3"><UiCopy value="Reference"/></th><th className="py-1 pr-3"><UiCopy value="Currency"/></th><th className="py-1 pr-3"><UiCopy value="Gross"/></th><th className="py-1 pr-3"><UiCopy value="Fee"/></th><th className="py-1"><UiCopy value="Net"/></th></tr></thead>
           <tbody><tr className="border-t border-slate-200 font-medium text-[#0B1F3A]">
             <td className="py-2 pr-3">{w.label}</td><td className="py-2 pr-3">{settlement.currency}</td><td className="py-2 pr-3">{settlement.gross}</td><td className="py-2 pr-3">{settlement.fee}</td><td className="py-2">{settlement.net}</td>
           </tr></tbody>
         </table>
         <p className="mt-2 text-xs text-[#475569]"><UiCopy value="Statement"/> {w.id} <UiCopy value="· External settlement record only — not a tax invoice or transfer receipt."/></p>
       </div>:<p className="whitespace-pre-wrap">{w.note}</p>}
       <p className="text-xs text-[#475569]">{w.source||w.id} · {w.created_at} {w.due&&" · Expiry "+w.due}</p>
       {w.kind==="bed"&&hospital&&w.state==="active"&&<Form kind="release" source={w.id}/>}
       {w.state==="pending"&&a.id!==w.author&&((admin&&w.kind==="vehicle")||(doctor&&w.kind==="guide"))&&<>
         <p className="text-[#475569]"><UiCopy value="Check the submitted reference independently before approving."/></p>
         <Form kind="approve" source={w.id}/><Form kind="reject" source={w.id}/>
       </>}
       {["vehicle","guide"].includes(w.kind)&&w.state==="approved"&&<Form kind="retire" source={w.id}/>}
     </article>;
   })}
   {patient&&!items.length&&!codes.length&&<p className="text-[#475569]"><UiCopy value="Room assignments, pickup codes and rehabilitation programmes will appear here when assigned."/></p>}
   <PrintReport/>
  </div>
 </PortalShell>;
}
