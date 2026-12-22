import {UiCopy} from "@/components/ui-copy";
import {Blackouts} from "@/components/blackouts";
import {getActor} from "@/lib/workflow";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {redirect} from "next/navigation";
import {PortalShell} from "@/components/portal-shell";
import {DeskForm,TripLocation} from "@/components/desk-form";
import {TranslatedText} from "@/components/translated-text";

function checked(result:any):any[]{
 if(result.error)throw Error("Service desk unavailable. Verify the migration.");
 return result.data||[];
}
export default async function Desk(){
 const a=await getActor();
 if(!a?.is_active||!["patient","doctor","local_partner","admin"].includes(a.role))redirect("/profile");
 const patient=a.role==="patient",doctor=a.role==="doctor",partner=a.role==="local_partner",admin=a.role==="admin";
 const entries=checked(await db.from("care_entries").select("*").or("author.eq."+a.id+",recipient.eq."+a.id).order("created_at",{ascending:false}));
 const cases=patient?checked(await db.from("cases").select("id,case_number").eq("patient_id",a.id)):[];
 const visits=patient||doctor&&a.affiliated_doctor_id?checked(await db.from("teleconsultations")
   .select("id,starts_at,patient:user_profiles!patient_id(full_name),doctor:doctors(full_name),hospital:hospitals(name)")
   .eq(patient?"patient_id":"doctor_id",patient?a.id:a.affiliated_doctor_id).eq("status","completed").order("starts_at",{ascending:false})):[];
 const trips=partner||cases.length?checked(await db.from("logistics_tasks").select("id,city,scheduled_at,task_type")
   .eq("status","en_route").in("task_type",["airport_pickup","hospital_transfer"])
   .in(partner?"partner_id":"case_id",partner?[a.id]:cases.map(c=>c.id))):[];
 const businesses=partner?checked(await db.from("partner_businesses").select("id,name,service_type").eq("owner_id",a.id).eq("status","approved")):[];
 const resources=businesses.length?checked(await db.from("partner_resources").select("id,label,business_id").in("business_id",businesses.map(b=>b.id))):[];
 const periods=resources.length?checked(await db.from("mb_blackouts").select("id,resource,starts,ends").eq("owner_id",a.id).gt("ends",new Date().toISOString()).order("starts")):[];
 const orders=admin?checked(await db.from("workspace_items").select("id,title,data,partner_businesses(name)").eq("kind","partner_order").eq("status","completed")):[];
 const card="rounded-2xl border border-slate-200 p-5 space-y-3 break-words";
 const has=(category:string,id:string)=>entries.some(e=>e.category===category&&e.source_id===id);
 const grants=entries.filter((e,i)=>e.category==="delegate"&&e.recipient===a.id&&e.details.Access==="Grant"&&
   !entries.slice(0,i).some(x=>x.category==="delegate"&&x.recipient===a.id&&x.source_id===e.source_id&&x.details.Branch===e.details.Branch));
 const settled=admin?new Set(checked(await db.from("care_entries").select("source_id").eq("category","settlement")).map(r=>r.source_id)):new Set();
 function contextFor(entry:any){
   const exercise=entry.category==="progress"?entries.find(x=>x.category==="exercise"&&x.id===entry.source_id):null;
   const id=exercise?.source_id||entry.source_id;
   const visit=visits.find(v=>v.id===id);
   if(visit)return [doctor?visit.patient?.full_name:visit.doctor?.full_name,exercise?.details.Exercise,visit.starts_at].filter(Boolean).join(" · ");
   return cases.find(c=>c.id===id)?.case_number||businesses.find(b=>b.id===id)?.name||orders.find(w=>w.id===id)?.title||id.slice(0,8);
 }
 const history=entries.filter(e=>e.category!=="position");
 return <PortalShell role={a.role} title="Service desk">
   <div className="space-y-5 text-sm">
    <p className="rounded-2xl bg-[#eff7f3] p-5"><TranslatedText text={patient?"Track your own visa and insurance updates here. Use the same reference for each update. Only enter a short nickname, never a passport number.":doctor?"Select a completed consultation. Saved instructions are visible to the patient. Medication notes are not signed prescriptions.":partner?"Manage branch shifts and active pickups. Branch staff get shift access only.":"Record commissions only after external settlement. No funds are transferred."}/></p>
    <div className="grid gap-4 lg:grid-cols-2">
    {trips.map(task=><article className={card} key={task.id}>
      <strong>{task.city} · {task.task_type} · {task.scheduled_at}</strong>
      <TripLocation driver={partner} source={task.id} point={entries.find(e=>e.source_id===task.id&&e.category==="position"&&Date.parse(e.created_at)>Date.now()-120000)?.details}/>
    </article>)}
    {cases.map(c=><article key={c.id} className={card}><strong>{c.case_number}</strong>
      <DeskForm source={c.id} category="visa"/><DeskForm source={c.id} category="claim"/>
    </article>)}
    {visits.map(v=><article key={v.id} className={card}>
      <strong>{doctor?v.patient?.full_name:v.doctor?.full_name} · {v.hospital?.name} · {v.starts_at}</strong>
      {doctor?["note","medication","exercise"].map(k=><DeskForm key={k} category={k} source={v.id}/>):
       !has("review",v.id)&&v.hospital&&<DeskForm category="review" source={v.id}/>}
    </article>)}
    {businesses.map(b=><article className={card} key={b.id}><strong>{b.name}</strong>
      {!["Travel agent","Travel platform"].includes(b.service_type)&&<Blackouts items={resources.filter(r=>r.business_id===b.id)} periods={periods.filter(p=>resources.some(r=>r.business_id===b.id&&r.id===p.resource))}/> }
      <DeskForm category="branch" source={b.id}/><DeskForm category="delegate" source={b.id}/>
    </article>)}
    {grants.map(g=><article className={card} key={g.id}><strong>{g.details.Branch}</strong><DeskForm category="rota" branch={g.details.Branch} source={g.source_id}/></article>)}
    {orders.filter(w=>!settled.has(w.id)).map(w=><article className={card} key={w.id}>
      <strong>{w.partner_businesses?.name} · {w.title} · {w.data.currency} {w.data.amount}</strong>
      <p>{w.id}</p><DeskForm category="settlement" source={w.id}/>
    </article>)}
    </div>
    {history.filter(e=>e.category==="exercise").map(e=>{
      const responses=history.filter(r=>r.category==="progress"&&r.source_id===e.id);
      const done=responses.filter(r=>r.details.Status==="Done").length;
      return <article className={card} key={e.id}>
        <h3 className="font-medium">{contextFor(e)} · {e.details.Exercise}</h3>
        <p>{e.details.Frequency} <UiCopy value="· Review"/> {e.details["Review date"]}</p>
        <progress className="w-full accent-emerald-800" max={responses.length||1} value={done}/>
        <p>{done} <UiCopy value="completed out of"/> {responses.length} <UiCopy value="self-reports. Latest ·"/> {responses[0]?.details.Status||"No report yet"}</p>
        {responses[0]?.details.Status==="Need help"&&<strong><UiCopy value="Help requested · contact the care team directly for time-sensitive concerns."/></strong>}
      </article>;
    })}
    <h2 className="text-xl"><TranslatedText text="History"/></h2>
    {!history.length&&<p><UiCopy value="No updates yet."/></p>}
    {history.map(e=><article key={e.id} className={card}>
      <strong>{e.category} · {new Date(e.created_at).toUTCString()} · {contextFor(e)}</strong>
      {Object.entries(e.details).map(([key,v])=><p key={key}><TranslatedText text={key}/> · {String(v)}</p>)}
      {e.category==="exercise"&&patient&&<DeskForm category="progress" source={e.id}/>}
    </article>)}
   </div>
 </PortalShell>;
}
