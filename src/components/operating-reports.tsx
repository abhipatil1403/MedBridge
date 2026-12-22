import {UiCopy} from "@/components/ui-copy";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {requireRole} from "@/lib/workflow";
import {computeDataIntelligence} from "@/lib/data-intelligence";
export async function OperatingReports(){
 await requireRole(["admin"]);
 const todayIso=new Date().toISOString().slice(0,10);
 const [cityRes,agentRes,settlementRes,oldestRes,hospitalsRes,doctorsRes,allCandidatesRes,failedSourcesRes]=await Promise.all([
   db.from("mb_city_report").select("*").order("due_for_review",{ascending:false}),
   db.from("mb_agent_report").select("*").order("agent_id"),
   db.from("mb_settlement_report").select("*").order("period",{ascending:false}),
   db.from("agent_ops_provider_candidates").select("id,status,last_seen_at,record").eq("status","pending").order("last_seen_at").limit(15),
   db.from("hospitals").select("id,name,city,accreditations,source_url,retrieved_at,verification").eq("is_active",true).is("deleted_at",null).limit(1000),
   db.from("doctors").select("id,full_name,specialty,city,primary_hospital_id,teleconsult_fee_usd,source_url,retrieved_at").eq("is_active",true).is("deleted_at",null).limit(1000),
   db.from("agent_ops_provider_candidates").select("status").limit(5000),
   db.from("agent_ops_sources").select("id,name,kind,last_error,failures,next_fetch_at").not("last_error","is",null).order("failures",{ascending:false}).limit(20),
 ]);
 const reports=[cityRes,agentRes,settlementRes,oldestRes];
 const intel=!hospitalsRes.error&&!doctorsRes.error&&!allCandidatesRes.error
   ? computeDataIntelligence({
       hospitals:hospitalsRes.data||[],
       doctors:doctorsRes.data||[],
       candidates:allCandidatesRes.data||[],
       todayIso,
     })
   : null;
 const bar=(val:number,total:number)=>total>0?Math.min(100,Math.round((val/total)*100)):0;
 return <section className="space-y-4 mb-6">
 {intel&&<details open className="rounded-xl border border-slate-200 p-4 bg-white space-y-4">
   <summary className="cursor-pointer font-medium text-[#0B1F3A]"><UiCopy value="Provider Data Intelligence Centre"/></summary>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
     {[
       ["Active hospitals",intel.totalHospitals],
       ["Cities covered",intel.citiesCovered],
       ["Active specialists",intel.totalDoctors],
       ["Duplicate hospital groups",intel.duplicateGroups.length],
       ["Pending candidates",intel.candidateCounts.pending],
       ["Published candidates",intel.candidateCounts.published],
       ["Stale hospital records (>180d)",intel.hospitalsStale],
       ["Failed discovery sources",failedSourcesRes.data?.length||0],
     ].map(([label,value])=><div key={String(label)} className="rounded-xl border border-slate-200 bg-[#FAFAF9] p-3">
       <p className="text-[#475569]">{label}</p>
       <p className="mt-1 text-xl font-medium text-[#0B1F3A]">{value}</p>
     </div>)}
   </div>
   <div className="grid gap-3 sm:grid-cols-2 text-xs">
     {[
       ["Hospitals missing accreditation",intel.hospitalsMissingAccreditation,intel.totalHospitals],
       ["Hospitals missing source URL",intel.hospitalsMissingSource,intel.totalHospitals],
       ["Doctors missing hospital link",intel.doctorsMissingAffiliation,intel.totalDoctors],
       ["Doctors missing consult fee",intel.doctorsMissingFee,intel.totalDoctors],
       ["Doctors missing source URL",intel.doctorsMissingSource,intel.totalDoctors],
     ].map(([label,count,total])=><div key={String(label)} className="space-y-1">
       <div className="flex justify-between text-[#475569]"><span>{label}</span><strong className="text-[#0B1F3A]">{count}/{total}</strong></div>
       <div className="h-2 w-full rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#0B5C4C]" style={{width:`${bar(Number(count),Number(total))}%`}}/></div>
     </div>)}
   </div>
   {!!intel.duplicateGroups.length&&<div className="border-t pt-3 text-xs space-y-1">
     <strong className="text-[#0B1F3A]"><UiCopy value="Possible duplicate hospitals (review manually)"/></strong>
     {intel.duplicateGroups.slice(0,10).map((group,idx)=><p key={idx} className="text-[#475569]">
       {group.map(h=>`${h.name} (${h.city||"?"})`).join(" · ")}
     </p>)}
   </div>}
   {!!failedSourcesRes.data?.length&&<div className="border-t pt-3 text-xs space-y-1">
     <strong className="text-[#0B1F3A]"><UiCopy value="Sources reporting errors"/></strong>
     {failedSourcesRes.data.map((src:any)=><p key={src.id} className="text-[#475569]">
       {src.name} ({src.kind}) · {src.last_error} · {src.failures||0} <UiCopy value="failures"/>
     </p>)}
   </div>}
 </details>}
 {reports.map(({data,error},i)=><details key={i} className="rounded-xl border p-4 bg-white">
 <summary className="cursor-pointer font-medium">{["Hospital coverage by city","Agent activity by week","Recorded external settlements","Oldest pending provider sightings"][i]}</summary>
 <p className="my-3">{["Review dates are missing or over 180 days old. Counts cover active listings.","Runs are grouped by creation date. Missing links do not establish zero work. Inspect run history for details.","Amounts are grouped by currency and UTC month. Only recorded settlements appear.","Open agent operations to review the oldest 15 candidates."][i]}</p>
 {error?"Report unavailable. Check migrations.":!data?.length?"No records yet.":i===3?data.map((v:any)=><p key={v.id}>{v.record?.name} · {v.record?.discovery_city} · {v.last_seen_at}</p>):
 <div className="overflow-x-auto"><table className="text-start text-sm w-full"><thead><tr>{Object.keys(data[0]).map(k=><th key={k} className="p-2 text-start">{k.replaceAll("_"," ")}</th>)}</tr></thead>
 <tbody>{data.map((r,j)=><tr className="border-t" key={j}>{Object.values(r).map((v,k)=><td className="p-2" key={k}>{String(v)}</td>)}</tr>)}</tbody></table></div>}
 </details>)}
 </section>;
}
