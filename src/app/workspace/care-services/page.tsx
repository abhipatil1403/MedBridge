import {TranslatedText} from "@/components/translated-text";
import {getActor} from "@/lib/workflow";
import {redirect} from "next/navigation";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {PortalShell,type PortalRole} from "@/components/portal-shell";
import {OperationForm as Form,PrintReport} from "@/components/operation-form";
import {PushPreferences} from "@/components/push-preferences";

async function rows(query:PromiseLike<{data:any;error:any}>):Promise<any[]>{
 const {data,error}=await query;
 if(error)throw Error("Unable to load operations. Check the operations migration.");
 return data||[];
}
const box="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 break-words";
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
 const [items,visits,events,trips,vehicles,codes,settlements,requests,retries]=await Promise.all([
   rows(work),
   doctor&&a.affiliated_doctor_id?rows(db.from("teleconsultations").select("id,starts_at,patient:user_profiles!patient_id(full_name)").eq("doctor_id",a.affiliated_doctor_id).eq("status","completed").order("starts_at",{ascending:false})):[],
   hospital&&a.affiliated_hospital_id?rows(db.from("journey_events").select("case_id,kind,cases(case_number)").eq("hospital_id",a.affiliated_hospital_id).order("created_at",{ascending:false})):[],
   partner?rows(db.from("logistics_tasks").select("id,city,status,scheduled_at,task_type").eq("partner_id",a.id).in("task_type",["airport_pickup","hospital_transfer"]).in("status",["assigned","delayed","en_route"])):[],
   partner?rows(db.from("partner_businesses").select("id").eq("owner_id",a.id).eq("status","approved").eq("service_type","Transport")):[],
   patient?rows(db.from("mb_pickup").select("task,code,expires,verified_at,mb_work(label,note)").eq("patient",a.id)):
   partner?rows(db.from("mb_pickup").select("task,expires,verified_at,tries").eq("driver",a.id)):[],
   admin?rows(db.from("care_entries").select("id,source_id,details").eq("category","settlement")):[],
   admin?rows(db.from("mb_requests").select("id,sender,body").eq("kind","account closure").eq("state","open").like("body","[Delete sign-in confirmed] %")):[],
   admin?rows(db.from("mb_privacy").select("request,subject").eq("state","approved")):[]
 ]);
 const programmes=items.filter(i=>i.kind==="programme");
 const active=items.filter(i=>i.state==="active"&&i.kind==="bed");
 const approved=items.filter(i=>i.kind==="vehicle"&&i.state==="approved"&&i.due>=today);
 return <PortalShell role={(a.role==="case_manager"?"coordinator":a.role) as PortalRole} title="Care operations">
  <div className="space-y-5 text-sm">
   <div className="print:hidden"><PushPreferences/></div>
   {patient&&codes.map(p=><article key={p.task} className={box}>
     <h2>Pickup · {p.mb_work?.label}</h2>
     <p>Only share this code after checking the vehicle and meeting the assigned driver.</p>
     <strong>{p.verified_at?"Verified":p.code&&Date.parse(p.expires)>Date.now()?p.code+" · expires "+new Date(p.expires).toUTCString():"Ask the driver for a new code"}</strong>
   </article>)}
   {partner&&<section className={box}>
     <h2 className="text-xl"><TranslatedText text="Driver assignments"/></h2>
     {vehicles.length>0&&<Form kind="vehicle"/>}
     {!trips.length&&<p>No open transfers assigned to your account.</p>}
     {trips.map(v=>{
       const check=codes.find(c=>c.task===v.id);
       return <article key={v.id} className="border-t pt-4">
         <strong>{v.city} · {v.task_type} · {v.scheduled_at} · {v.status}</strong>
         {v.status!=="en_route"?<Form kind="en_route" source={v.id}/>:<>
           {check?.verified_at||(!check&&!approved.length)?<Form kind="completed" source={v.id}/>:check&&Date.parse(check.expires)>Date.now()?
            <Form kind="verify" source={v.id}/>:<Form kind="pickup" source={v.id} vehicles={approved}/>}
           <Form kind="delayed" source={v.id}/>
         </>}
       </article>;
     })}
   </section>}
   {hospital&&<section className={box}>
     <h2 className="text-xl"><TranslatedText text="Ward allocations"/></h2>
     <p>Use a unique ward and bed identifier. Discharge releases the allocation.</p>
     {events.filter((e,i)=>events.findIndex(v=>v.case_id===e.case_id)===i&&["scheduled","admitted","treatment"].includes(e.kind)&&!active.some(w=>w.source===e.case_id)).map(e=>
       <details key={e.case_id}><summary>{e.cases?.case_number||e.case_id} · {e.kind}</summary><Form kind="bed" source={e.case_id}/></details>)}
   </section>}
   {doctor&&<section className={box}>
    <details><summary>Write a public condition guide</summary>
      <p>Use public information only. A second doctor must review the text and source before publication.</p><Form kind="guide"/>
    </details>
    {visits.map(v=><details key={v.id}><summary>{v.patient?.full_name} · {v.starts_at} · Rehabilitation</summary>
      <Form kind="programme" source={v.id}/></details>)}
   </section>}
   {programmes.map(p=>{
     const scores=items.filter(i=>i.kind==="assessment"&&i.source===p.id);
     return <article className={box} key={p.id}>
       <h2 className="text-xl">{p.label} · {p.state}</h2>
       <p>{visits.find(v=>v.id===p.source)?.patient?.full_name} · Review {p.due}</p><p>{p.note}</p>
       {patient&&p.state==="active"&&!scores.some(s=>s.due===today)&&<Form kind="assessment" source={p.id}/>}
       {doctor&&p.state==="active"&&<Form kind="complete" source={p.id}/>}
       {scores.map(s=>{const [pain,mobility]=s.label.split("/");return <div key={s.id} className="border-t py-2">
         <p>{s.due} · {s.note}</p>
         <label>Pain {pain}/10 <progress max={10} value={pain}/></label>{" "}
         <label>Mobility {mobility}/10 <progress max={10} value={mobility}/></label>
       </div>;})}
     </article>;
   })}
   {admin&&<section className={box}>
    <h2 className="text-xl">Reconciliation and privacy</h2>
    {settlements.filter(e=>!items.some(w=>w.kind==="invoice"&&w.source===e.id)).map(e=><details key={e.id}>
     <summary>Match external payment · {e.source_id} · {e.details.Currency}</summary><Form kind="invoice" source={e.id}/></details>)}
    {requests.map(r=><details key={r.id}><summary>Delete sign-in · {r.sender}</summary><p>{r.body}</p><Form kind="closure" source={r.id}/></details>)}
    {retries.map(r=><article key={r.request}>{r.subject}<Form kind="retry" source={r.request}/></article>)}
   </section>}
   {items.filter(i=>!["programme","assessment"].includes(i.kind)).map(w=><article className={box} key={w.id}>
     <strong>{w.kind} · {w.label} · {w.state}</strong>
     <p>{w.note}</p>
     <p>{w.source||w.id} · {w.created_at} {w.due&&" · Expiry "+w.due}</p>
     {w.kind==="invoice"&&<p>Statement {w.id} · External settlement record only</p>}
     {w.kind==="bed"&&hospital&&w.state==="active"&&<Form kind="release" source={w.id}/>}
     {w.state==="pending"&&a.id!==w.author&&((admin&&w.kind==="vehicle")||(doctor&&w.kind==="guide"))&&<>
       <p>Check the submitted reference independently before approving.</p>
       <Form kind="approve" source={w.id}/><Form kind="reject" source={w.id}/>
     </>}
     {["vehicle","guide"].includes(w.kind)&&w.state==="approved"&&<Form kind="retire" source={w.id}/>}
   </article>)}
   {patient&&!items.length&&!codes.length&&<p>Room assignments, pickup codes and rehabilitation programmes will appear here when assigned.</p>}
   <PrintReport/>
  </div>
 </PortalShell>;
}
