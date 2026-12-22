import {UiCopy} from "@/components/ui-copy";
import {OperatingReports} from "./operating-reports";
import {SecurityAuditPanel} from "./security-audit-panel";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/workflow";

const measures:Record<string,string[]> = {
 research:["sources","new_or_changed_evidence","provider_candidates","source_failures"],
 outreach:["campaigns","eligible_contacts","drafted"],
 content:["briefs","drafted","blocked"],
 finance:["pending_payments","gateway_reads","discrepancies","reminder_drafts"],
 enquiries:["active_cases_checked","patient_waiting","hospital_waiting","handoffs"],
 partners:["new_enquiries","pending_businesses","active_ground_tasks","open_bookings"],
 quality:["failed_runs","actions_checked","sources_checked"],
};
export async function AdminPulse(){
 await requireRole(["admin"]);
 const [coverage,jobs,findings,drafts]=await Promise.all([
   db.from("medbridge_operations_summary").select("*").maybeSingle(),
   db.from("medbridge_latest_agent_jobs").select("*"),
   db.from("agent_ops_findings").select("agent_id,title,priority").eq("state","open").order("priority",{ascending:false}).limit(8),
   db.from("agent_ops_actions").select("agent_id,title").eq("status","proposed").order("priority",{ascending:false}).limit(8)
 ]);
 return <details className="mb-5 rounded-2xl border border-slate-200 bg-white p-5">
   <summary className="cursor-pointer font-medium"><UiCopy value="Catalogue coverage, bookings and agent results"/></summary>
   <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {coverage.error?<p><UiCopy value="Coverage metrics unavailable. Check the journey migration."/></p>:Object.entries(coverage.data||{}).map(([k,v])=>
      <div className="rounded-xl bg-[#eff7f3] p-4" key={k}><strong className="text-xl">{String(v)}</strong><p>{k.replaceAll("_"," ")}</p></div>)}
    {Object.entries(measures).map(([agent,keys])=>{
      const job=jobs.data?.find(row=>row.agent_id===agent);
      return <section key={agent} className="border-t py-3 text-sm">
        <strong className="capitalize">{agent} · {jobs.error?"Unavailable":job?.status||"No run"}</strong>
        {job&&<p>{new Date(job.created_at).toUTCString()} {job.error_code}</p>}
        {keys.filter(k=>Number.isFinite(job?.summary?.[k])).map(k=><p key={k}>{k.replaceAll("_"," ")} · {job.summary[k]}</p>)}
        {job?.status==="succeeded"&&!keys.some(k=>Number(job.summary?.[k])>0)&&<p><UiCopy value="No positive counts reported. Check inputs and eligibility."/></p>}
      </section>;
    })}
   </div>
   <div className="grid gap-4 sm:grid-cols-2">{[findings,drafts].map((set,i)=><section key={i}>
    <h3 className="font-medium">{i?"Awaiting approval":"Open findings"} <UiCopy value="· Top 8"/></h3>
    {set.error?"Unavailable":set.data.length?set.data.map((r,n)=><p key={n} className="mt-2 text-sm">{r.agent_id} · {r.title}</p>):"None pending"}
   </section>)}</div>
   <OperatingReports/>
   <SecurityAuditPanel/>
   <div className="mt-4 flex flex-wrap gap-3">
     <a className="editorial-button-outline" href="/admin/agents"><UiCopy value="Open agent operations"/></a>
     <a className="editorial-button-outline" href="/admin/integrations">External integrations &amp; readiness</a>
   </div>
 </details>;
}
