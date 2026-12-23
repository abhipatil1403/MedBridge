import {Changes,PassportAccess} from "@/components/coordination";
import {CaseReplay} from "@/components/followthrough";
import {TripPlanner,Handover} from "@/components/journey-extension";
import {PackageBuilder,CommunicationHub} from "@/components/care-tools";
import {CarePreview} from "@/components/care-preview";
import {UiCopy} from "@/components/ui-copy";
import {CareRecords,PrintRecord} from "@/components/care-records";
import {CareCalendar} from "@/components/care-calendar";
import {QuoteReader} from "@/components/quote-reader";
import {JourneyTools} from "@/components/journey-tools";
import {quoteLabel} from "@/lib/care-matching";
import {computeJourneyProgress,checkDocumentChecklist,buildUnifiedTimeline,summarizeObligations} from "@/lib/journey-intelligence";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { redirect, notFound } from "next/navigation";
import { PortalShell, type PortalRole } from "@/components/portal-shell";
import { JourneyForm } from "@/components/journey-form";
import Link from "next/link";

const date = (v:string) => new Date(v).toLocaleString("en-GB",{timeZone:"UTC"})+" UTC";
export default async function Journey({searchParams}:{searchParams:Promise<{case?:string;page?:string}>}) {
  const a=await getActor();
  if(!a?.is_active || !["patient","provider_owner","admin","coordinator","case_manager"].includes(a.role)) redirect("/profile");
  const patient=a.role==="patient", hospital=a.role==="provider_owner";
  const params=await searchParams;
  const page=Math.max(0,Math.floor(Number(params.page)||0));
  let query=db.from("cases").select("id,case_number,target_specialty,stage,visa_invitation_status,budget_max_usd,assigned_coordinator_id");
  if(patient) query=query.eq("patient_id",a.id);
  if(a.role==="coordinator") query=query.eq("assigned_coordinator_id",a.id);
  if(a.role==="case_manager") query=query.eq("assigned_case_manager_id",a.id);
  if(hospital){
    if(!a.affiliated_hospital_id) redirect("/provider");
    const accepted=await db.from("quotes").select("case_id").eq("status","accepted").eq("is_verified",true)
      .eq("hospital_id",a.affiliated_hospital_id);
    if(accepted.error) throw Error("Unable to load accepted plans.");
    query=query.in("id",accepted.data.map(q=>q.case_id));
  }
  if(params.case) query=query.eq("id",params.case);
  const rows=await query.order("created_at",{ascending:false}).range(params.case?0:page*30,params.case?0:page*30+30);
  if(rows.error) throw Error("Unable to load journeys.");
  const c=rows.data[0];
  if(params.case&&!c) notFound();
  const role=(a.role==="case_manager"?"coordinator":a.role) as PortalRole;
  const shell=(children:React.ReactNode)=><PortalShell role={role} title="Care journey">{children}</PortalShell>;
  if(!params.case) return shell(<div className="space-y-4">
    <h2 className="text-2xl"><UiCopy value="Choose a case"/></h2>
    {!c && <p><UiCopy value="No eligible cases yet."/></p>}
    {rows.data.slice(0,30).map(row=><Link key={row.id} className="block rounded-2xl border p-5 hover:bg-emerald-50" href={"/workspace/journey?case="+row.id}>
      {row.case_number} · {row.target_specialty} · {row.stage.replaceAll("_"," ")}
    </Link>)}
    {page>0 && <Link href={"?page="+(page-1)}><UiCopy value="Previous"/> </Link>}
    {rows.data.length>30 && <Link href={"?page="+(page+1)}><UiCopy value="Next"/></Link>}
  </div>);
  let events=db.from("journey_events").select("id,hospital_id,kind,note,occurs_at,estimated,actual,currency,created_at").eq("case_id",c.id);
  if(!patient) events=events.not("hospital_id","is",null);
  if(hospital) events=events.eq("hospital_id",a.affiliated_hospital_id);
  let quotes=db.from("quotes").select("id,hospital_id,status,total_amount_usd,estimated_stay_days,inclusions,exclusions,valid_until,hospital:hospitals(name,city,retrieved_at)")
    .eq("case_id",c.id).eq("is_verified",true).in("status",["sent","accepted"]);
  if(hospital) quotes=quotes.eq("hospital_id",a.affiliated_hospital_id).eq("status","accepted");
  const [history,plans,bookings,visits,trips,obligations,checkins,inboxRequests,caseMessages,escalationsList]=await Promise.all([
    events.order("created_at",{ascending:false}),quotes,
    patient?db.from("workspace_items").select("id,title,status,due_at").eq("owner_id",a.id).eq("case_id",c.id).eq("kind","partner_order"):null,
    patient?db.from("teleconsultations").select("id,consult_type,status,starts_at").eq("patient_id",a.id).eq("case_id",c.id):null,
    patient?db.from("logistics_tasks").select("id,task_type,status,scheduled_at").eq("case_id",c.id):null,
    patient?db.from("workspace_items").select("id,title,status,data").eq("owner_id",a.id).eq("kind","obligation"):null,
    patient?db.from("recovery_checkins").select("id,milestone_days,status,due_on").eq("patient_id",a.id).eq("case_id",c.id).order("milestone_days"):null,
    patient?db.from("mb_requests").select("id,kind,state,due,body,reply,changed_at").eq("source",c.id).or(`sender.eq.${a.id},receiver.eq.${a.id}`):null,
    patient?db.from("case_messages").select("id,sender_type,channel,message_text,created_at").eq("case_id",c.id).order("created_at",{ascending:false}).limit(20):null,
    patient?db.from("escalations").select("id,escalation_reason,status,created_at").eq("patient_id",a.id).eq("case_id",c.id).order("created_at",{ascending:false}).limit(15):null,
  ]);
  if(history.error||plans.error||bookings?.error||visits?.error||trips?.error) throw Error("Journey unavailable. Verify the journey migration.");
  const routes=patient?await db.from("mb_routes").select("kind,source,receiver,label").eq("sender",a.id).eq("source",c.id).eq("kind","quote clarification"):null;
  const recipients=routes?.data?.length?await db.from("user_profiles").select("id,affiliated_hospital_id").in("id",routes.data.map(r=>r.receiver)).eq("is_active",true).eq("role","provider_owner"):null;
  const links=(routes?.data||[]).map(r=>({...r,hospital_id:recipients?.data?.find(u=>u.id===r.receiver)?.affiliated_hospital_id}));
  const coordinator=patient&&c.assigned_coordinator_id?await db.from("user_profiles").select("full_name").eq("id",c.assigned_coordinator_id).eq("is_active",true).maybeSingle():null;
  const docs=patient?await db.from("case_documents").select("doc_category,file_name").eq("case_id",c.id).eq("uploaded_by",a.id):null;
  const last=history.data.find(e=>e.hospital_id);
  const accepted=plans.data.filter(q=>q.status==="accepted");
  const theatre=patient?await db.rpc("mb_capacity",{actor:a.id,p:{op:"mine",case_id:c.id}}):null;
  const todayIso=new Date().toISOString().slice(0,10);
  const obligationSummary=summarizeObligations((obligations?.data||[]) as any);
  const timeline=patient?buildUnifiedTimeline({
    todayIso,
    consultations:visits?.data||[],
    transfers:trips?.data||[],
    bookings:bookings?.data||[],
    checkins:checkins?.data||[],
    requests:(inboxRequests?.data||[]).filter(r=>r.state==="open"),
  }):[];
  const communications=patient?[
    ...(caseMessages?.data||[]).map(m=>({id:`msg:${m.id}`,kind:"Case message",label:`${m.sender_type} · ${m.channel.replaceAll("_"," ")}`,body:String(m.message_text||"").slice(0,220),at:m.created_at,href:`/patient/cases/${c.id}?tab=messages`})),
    ...(escalationsList?.data||[]).map(e=>({id:`esc:${e.id}`,kind:"Care team escalation",label:e.status,body:String(e.escalation_reason||"").slice(0,220),at:e.created_at,href:`/patient/cases/${c.id}?tab=messages`})),
    ...(inboxRequests?.data||[]).map(r=>({id:`req:${r.id}`,kind:"Task request",label:`${r.kind} · ${r.state}`,body:String(r.reply||r.body||"").slice(0,220),at:r.changed_at||todayIso,href:"/workspace/inbox"})),
  ].sort((x,y)=>String(y.at||"").localeCompare(String(x.at||""))).slice(0,25):[];
  const overdueCount=timeline.filter(item=>item.overdue).length;
  const progress=patient?computeJourneyProgress({
    caseId:c.id,
    documentCount:docs?.data?.length||0,
    verifiedQuoteCount:plans.data.length,
    acceptedQuoteCount:accepted.length,
    latestHospitalEvent:last?.kind||null,
    visaStatus:c.visa_invitation_status||null,
    completedVisits:(visits?.data||[]).filter(v=>v.status==="completed").length,
    openObligations:obligationSummary.openCount,
    overdueCount,
  }):null;
  const docChecklist=patient?checkDocumentChecklist(c.target_specialty,docs?.data||[]):[];
  const totals:Record<string,number[]>={};
  for(const e of history.data.filter(e=>e.kind==="expense")){
    const row=totals[e.currency]??=[0,0];
    row[0]+=Math.round(e.estimated*100); row[1]+=Math.round(e.actual*100);
  }
  const allTerms=[...new Set<string>(plans.data.flatMap(q=>[...(q.inclusions||[]),...(q.exclusions||[])])
    .map(s=>quoteLabel(String(s))).filter(Boolean))];
  const panel="rounded-2xl border border-slate-200 bg-white p-5 space-y-3";
  return shell(<div className="space-y-5 text-sm">
    <Link className="partner-text-link" href="/workspace/journey"><UiCopy value="All journeys"/></Link>
    <header className="rounded-2xl bg-[#eff7f3] p-6 space-y-3">
      <h2 className="text-2xl">{c.case_number} · {c.target_specialty}</h2>
      <p><UiCopy value="Case stage ·"/> {c.stage.replaceAll("_"," ")} {patient && " · Visa invitation · "+(c.visa_invitation_status||"not requested").replaceAll("_"," ")}</p>
      <strong>{last?"Hospital update · "+last.kind.replaceAll("_"," "):accepted.length?"Awaiting admission request":plans.data.length?"Review your quotes":"Waiting for verified quotes"}</strong>
      {patient && <div className="flex flex-wrap gap-4">
        <p className="w-full"><UiCopy value="Coordinator ·"/> {coordinator?.data?.full_name||"Assignment pending"} · {docs?.error?"Documents unavailable":(docs?.data?.length||0)+" uploads"}</p>
        <Link className="partner-text-link" href="/workspace/inbox"><UiCopy value="Requests and replies"/></Link>
        <Link className="partner-text-link" href="/workspace/desk"><UiCopy value="Recovery, visa and claims"/></Link>
        <Link className="partner-text-link" href="/workspace/finance"><UiCopy value="Payment obligations"/></Link>
        <Link className="partner-text-link" href={"/patient/cases/"+c.id}>Open case &amp; reports</Link>
        <Link className="partner-text-link" href="/medical-visa"><UiCopy value="Visa checklist"/></Link>
        <Link className="partner-text-link" href="/partner-with-us#partner-services"><UiCopy value="Find services"/></Link>
        <Link className="partner-text-link" href="/workspace/services"><UiCopy value="Service bookings"/></Link>
      </div>}
    </header>
    {patient&&<><Changes key={"changes"+c.id} caseId={c.id}/><PassportAccess key={"pass"+c.id} caseId={c.id}/></>}
    {patient&&progress&&<CarePreview key={c.id} items={timeline} steps={progress.milestones} docs={docChecklist} offers={plans.data as any} reference={c.case_number} procedure={(theatre?.data||[]).map((s:{starts:string})=>s.starts).filter((v:string)=>v>=todayIso).sort()[0]||""} today={todayIso} caseId={c.id}/>}
    {patient&&progress&&<section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Journey progress ·"/> {progress.completed}/{progress.total} ({progress.percent}%)</h3>
        {overdueCount>0&&<span className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-0.5 text-xs font-medium text-amber-900">{overdueCount} <UiCopy value="overdue"/></span>}
      </div>
      <progress className="w-full accent-[#0B5C4C]" max={progress.total} value={progress.completed}/>
      <div className="rounded-xl border border-[#0B5C4C]/20 bg-[#eff7f3] p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-[#0B5C4C]"><UiCopy value="Next recommended action"/></p>
        <p className="mt-1 font-medium text-[#0B1F3A]">{progress.nextAction.title}</p>
        <p className="text-xs text-[#475569]">{progress.nextAction.detail}</p>
        <Link className="partner-text-link mt-2 inline-block" href={progress.nextAction.href}><UiCopy value="Open next step"/></Link>
      </div>

      {obligationSummary.openCount>0&&<p className="text-xs text-[#0B1F3A]">
        <strong><UiCopy value="Open payment obligations:"/></strong> {obligationSummary.openCount}
        {Object.entries(obligationSummary.totalsByCurrency).map(([cur,amt])=>` · ${cur} ${amt.toFixed(2)}`).join("")}
        {" "}— <Link className="partner-text-link" href="/workspace/finance"><UiCopy value="Review obligations"/></Link>
      </p>}
    </section>}
    {patient&&!!docChecklist.length&&<section className={panel}>
      <h3 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Document readiness checklist"/></h3>
      <p className="text-xs text-[#475569]"><UiCopy value="Filename and category hints only. Confirm exact clinical and embassy requirements with your coordinator."/></p>
      <ul className="grid gap-2 sm:grid-cols-2 text-xs">
        {docChecklist.map(item=><li key={item.id} className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
          <strong className={item.found?"text-[#0B5C4C]":"text-[#0B1F3A]"}>{item.found?"Likely uploaded":"Check / upload"} · {item.label}</strong>
          <p className="mt-1 text-[#475569]">{item.hint}</p>
        </li>)}
      </ul>
    </section>}
    {patient&&<QuoteReader/>}
    {patient&&<section className={panel}>
      <CareCalendar key={c.id} title="Care itinerary" entries={[...timeline,
        ...(theatre?.data??[]).map((slot:{id:string;starts:string;ends:string})=>({id:slot.id,at:slot.starts,end:slot.ends,title:"Hospital procedure",status:"Scheduled"})),
        ...history.data.filter(e=>e.hospital_id&&e.occurs_at).map(e=>({id:e.id,title:e.kind.replaceAll("_"," "),at:e.occurs_at,status:"Journey history"}))
      ]}/>
      {theatre?.error&&<p role="alert"><UiCopy value="Procedure times could not be loaded. Confirm your schedule with the hospital."/></p>}
    </section>}
    {(patient||hospital)&&history.data.filter(e=>e.kind==="discharge"&&e.hospital_id).map(e=>{
      const details=history.data.filter(r=>r.hospital_id===e.hospital_id&&r.created_at>=e.created_at&&["follow_up","reviewed"].includes(r.kind)).reverse();
      const title="Discharge record · "+c.case_number+" · "+date(e.created_at);
      return <section className={panel} key={e.id}>
        <h3 className="text-lg font-medium">{title}</h3>
        <p className="whitespace-pre-wrap">{e.note}</p>
        <PrintRecord title={title} lines={["Coordination record. Refer to your hospital for signed clinical instructions.",c.target_specialty||"",...[e,...details].map(r=>[r.kind.replaceAll("_"," "),date(r.occurs_at||r.created_at),r.note].join(" · "))]}/>
      </section>;
    })}
    <div id="hospital-events" className="scroll-mt-24"/>
    {patient&&<TripPlanner key={"travel"+c.id} id={c.id} today={todayIso} events={timeline}
     history={history.data.filter(e=>e.hospital_id&&e.occurs_at).map(e=>({title:e.kind.replaceAll("_"," "),status:"Hospital update",at:e.occurs_at,href:"#journey-events"}))}
     offers={plans.data.filter(q=>Number(q.total_amount_usd)>0&&q.valid_until>=todayIso).map(q=>({name:(Array.isArray(q.hospital)?q.hospital[0]:q.hospital)?.name||"Offer",amount:Number(q.total_amount_usd)}))}/>}
    {(patient||hospital)&&Array.from(new Set(accepted.map(q=>String(q.hospital_id)))).map(h=><Handover key={c.id+h} id={c.id} hospital={h} owner={hospital}/>)}
    {(patient||hospital||a.role==="admin")&&<CaseReplay key={c.id+"history"} id={c.id}/>}
    <div id="journey-events"/>
    {patient&&<PackageBuilder key={c.id} id={c.id} offers={(plans.data||[]).map(o=>({...o,hospital:Array.isArray(o.hospital)?o.hospital[0]||null:o.hospital}))} budget={Number(c.budget_max_usd)||0} today={todayIso}/>}
    {patient&&<JourneyTools offers={plans.data as any} totals={totals} routes={links} initialBudget={Number(c.budget_max_usd)||0} today={todayIso}/>}
    <div className="grid gap-4 md:grid-cols-2">{plans.data.map((q:any)=><article className={panel} key={q.id}>
      <h3 className="text-lg">{q.hospital?.name} · {q.status}</h3>
      <p>USD {q.total_amount_usd} · {q.estimated_stay_days??"Unspecified"} <UiCopy value="days · Valid until"/> {q.valid_until||"unconfirmed"}</p>
      <p><UiCopy value="Included ·"/> {q.inclusions?.join(", ")||"Ask hospital"}</p>
      <p><UiCopy value="Excluded ·"/> {q.exclusions?.join(", ")||"Ask hospital"}</p>
      {q.status==="accepted"&&(patient||hospital)&&<CareRecords scope="billing" source={q.id} label={c.case_number+" · "+q.hospital?.name+" · USD "+q.total_amount_usd}/>}
      {q.status==="accepted" && (patient||hospital) && (!last||last.kind==="withdrawn"||last.hospital_id===q.hospital_id) &&
        <JourneyForm key={last?.id||"initial"} caseId={c.id} hospital={q.hospital_id} patient={patient} previous={last?.id} stage={last?.kind}/>}
    </article>)}</div>
    {patient && plans.data.length>1 && allTerms.length>0 && <section className={panel}>
      <h3 className="text-xl"><UiCopy value="Compare quote terms"/></h3>
      <p><UiCopy value="Common equivalent labels are grouped. Quantities and limits stay separate. Ask each hospital to clarify missing or differently named items."/></p>
      <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>
        <th><UiCopy value="Item"/></th>{plans.data.map((q:any)=><th key={q.id} className="p-2">{q.hospital?.name} · USD {q.total_amount_usd}</th>)}
      </tr></thead><tbody>{allTerms.map(term=><tr key={term} className="border-t"><th className="font-medium">{term}</th>
        {plans.data.map(q=>{
          const matches=(s:string)=>quoteLabel(s)===term;
          const included=q.inclusions?.some(matches),excluded=q.exclusions?.some(matches);
          return <td key={q.id} className="p-2">{included&&excluded?"Conflicting terms":included?"Included":excluded?"Excluded":"Ask hospital"}</td>;
        })}</tr>)}</tbody></table></div>
    </section>}
    {patient && <section className={panel}>
      <h3 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Unified upcoming calendar"/></h3>
      <p className="text-xs text-[#475569]"><UiCopy value="Appointments, transfers, partner bookings, recovery check-ins and open task deadlines."/></p>
      {!timeline.length&&<p className="text-[#475569]"><UiCopy value="No linked arrangements yet."/></p>}
      <ul className="divide-y divide-slate-200">
        {timeline.map(item=><li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <div>
            <Link className="font-medium text-[#0B1F3A] hover:underline" href={item.href}>{item.title}</Link>
            <p className="text-xs text-[#475569]">{item.kind} · {item.status.replaceAll("_"," ")} · {item.at?date(item.at):"Date pending"}</p>
          </div>
          {item.overdue&&<span className="inline-flex rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-900"><UiCopy value="Overdue"/></span>}
        </li>)}
      </ul>
    </section>}
    {patient && <section className={panel}>
      <h3 className="text-xl font-medium text-[#0B1F3A]"><UiCopy value="Communication history"/></h3>
      <p className="text-xs text-[#475569]"><UiCopy value="Combined recent case messages, care-team requests and task inbox threads."/></p>
      <CommunicationHub entries={communications}/>
    </section>}
    {patient && <section className={panel}>
      <h3 className="text-xl"><UiCopy value="Private trip journal"/></h3>
      <p><UiCopy value="Self-reported entries only. Use your case for messages to your care team."/></p>
      {Object.entries(totals).map(([currency,[budget,spent]])=><p key={currency}>{budget>0&&<progress className="block w-full accent-[#0B5C4C]" aria-label={currency} value={Math.min(budget,Math.max(0,spent))} max={budget}/>}{currency} <UiCopy value="· Planned"/> {(budget/100).toFixed(2)} <UiCopy value="· Spent"/> {(spent/100).toFixed(2)} <UiCopy value="· Balance"/> {((budget-spent)/100).toFixed(2)}</p>)}
      <JourneyForm caseId={c.id} patient/>
    </section>}
    <section className={panel}><h3 className="text-xl"><UiCopy value="Journey history"/></h3>
      {!history.data.length&&<p><UiCopy value="No updates yet."/></p>}
      {history.data.map(e=><div className="border-t pt-3 break-words" key={e.id}>
        <strong>{e.kind.replaceAll("_"," ")}</strong> · {date(e.created_at)}
        <p>{e.note} {e.occurs_at&&" · "+date(e.occurs_at)}</p>
        {e.currency&&<p>{e.currency} <UiCopy value="· Planned"/> {e.estimated} <UiCopy value="· Spent"/> {e.actual}</p>}
      </div>)}
    </section>
  </div>);
}
