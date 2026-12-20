import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {requireRole} from "@/lib/workflow";
export async function OperatingReports(){
 await requireRole(["admin"]);
 const reports=await Promise.all([
   db.from("mb_city_report").select("*").order("due_for_review",{ascending:false}),
   db.from("mb_agent_report").select("*").order("agent_id"),
   db.from("mb_settlement_report").select("*").order("period",{ascending:false}),
   db.from("agent_ops_provider_candidates").select("id,status,last_seen_at,record").eq("status","pending").order("last_seen_at").limit(15)
 ]);
 return <section className="space-y-4 mb-6">
 {reports.map(({data,error},i)=><details key={i} className="rounded-xl border p-4 bg-white">
 <summary className="cursor-pointer font-medium">{["Hospital coverage by city","Agent activity by week","Recorded external settlements","Oldest pending provider sightings"][i]}</summary>
 <p className="my-3">{["Review dates are missing or over 180 days old. Counts cover active listings.","Runs are grouped by creation date. Missing links do not establish zero work. Inspect run history for details.","Amounts are grouped by currency and UTC month. Only recorded settlements appear.","Open agent operations to review the oldest 15 candidates."][i]}</p>
 {error?"Report unavailable. Check migrations.":!data?.length?"No records yet.":i===3?data.map((v:any)=><p key={v.id}>{v.record?.name} · {v.record?.discovery_city} · {v.last_seen_at}</p>):
 <div className="overflow-x-auto"><table className="text-start text-sm w-full"><thead><tr>{Object.keys(data[0]).map(k=><th key={k} className="p-2 text-start">{k.replaceAll("_"," ")}</th>)}</tr></thead>
 <tbody>{data.map((r,j)=><tr className="border-t" key={j}>{Object.values(r).map((v,k)=><td className="p-2" key={k}>{String(v)}</td>)}</tr>)}</tbody></table></div>}
 </details>)}
 </section>;
}
