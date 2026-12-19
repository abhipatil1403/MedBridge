// Read-only audit. Does not schedule jobs, publish, approve, or send messages.
import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
let env={};
for(const file of [new URL('../../.env.local',import.meta.url),new URL('../.env',import.meta.url)]){
 try{Object.assign(env,parseEnv(await readFile(file,'utf8')));}catch(e){if(e.code!=='ENOENT')throw e;}
}
Object.assign(env,process.env);
const url=env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
if(!url || !key)throw Error('Local server Supabase configuration is missing. Use the SQL verification file in the Supabase dashboard instead.');
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(15000)})}});
const report={read_only:true,checked_at:new Date().toISOString(),checks:{}};
async function check(name,query,format=data=>data){
 try{const r=await query;if(r.error){report.checks[name]={error_code:r.error.code || 'DATABASE',available:false};return;}report.checks[name]=format(r.data,r.count);}
 catch{report.checks[name]={available:false,error_code:'NETWORK_OR_TIMEOUT'};}
}
await check('agents',db.from('agent_ops_agents').select('id,enabled,interval_seconds'));
if(report.checks.agents?.available===false){console.log(JSON.stringify(report,null,2));process.exitCode=1;}else{
await check('paused',db.from('agent_ops_settings').select('paused').single());
if(process.argv.includes('--care-quality')){
 await check('care_quality_runs',db.from('agent_ops_jobs').select('id,agent_id,status,error_code,created_at,started_at,finished_at,summary,checkpoint').in('agent_id',['enquiries','quality']).order('created_at',{ascending:false}).limit(10),data=>data.map(r=>({...r,checkpoint:undefined,saved_steps:Object.keys(r.checkpoint || {}),saved_findings:Object.keys(r.checkpoint?.__findings || {}).length})));
 await check('care_quality_findings',db.from('agent_ops_findings').select('id,agent_id,title,state,last_seen_at').in('agent_id',['enquiries','quality']).order('last_seen_at',{ascending:false}).limit(15));
 await check('worker',db.from('agent_ops_workers').select('id,status,heartbeat_at').eq('id','serverless'));
 console.log(JSON.stringify(report,null,2));
}else{
await check('worker',db.from('agent_ops_workers').select('id,status,heartbeat_at').eq('id','serverless'));
await check('recent_runs',db.from('agent_ops_jobs').select('id,agent_id,status,error_code,started_at,finished_at,summary').order('created_at',{ascending:false}).limit(30));
await check('runtime_budget',db.from('agent_ops_free_runtime').select('day,runs,reserved_ms,cpu_ms,lease_until'));
const counts=[
 ['sources_enabled','agent_ops_sources',q=>q.eq('enabled',true)],
 ['accepted_evidence','agent_ops_evidence',q=>q.eq('review_status','accepted')],
 ['provider_candidates_pending','agent_ops_provider_candidates',q=>q.eq('status','pending')],
 ['active_campaigns','agent_ops_campaigns',q=>q.eq('status','active')],
 ['permitted_contacts','agent_ops_contacts',q=>q.eq('outreach_allowed',true).is('suppressed_at',null)],
 ['queued_briefs','agent_ops_briefs',q=>q.eq('status','queued')],
 ['due_consultations','teleconsultations',q=>q.eq('workflow_state','awaiting_payment').neq('status','cancelled')],
 ['new_partner_enquiries','partner_service_enquiries',q=>q.eq('status','new')],
 ['open_handoffs','escalations',q=>q.in('status',['open','claimed'])],
 ['failed_jobs','agent_ops_jobs',q=>q.eq('status','failed')],
 ['linked_run_outputs','agent_ops_run_outputs',q=>q],
];
for(const [name,table,filter] of counts)await check(name,filter(db.from(table).select('*',{count:'exact',head:true})),(_data,count)=>({count}));
await check('source_health',db.from('agent_ops_sources').select('kind,enabled,last_fetched_at,next_fetch_at,last_error,failures').limit(50));
await check('latest_actions',db.from('agent_ops_actions').select('id,job_id,agent_id,kind,status,quality,created_at').order('created_at',{ascending:false}).limit(20),data=>data.map(r=>({...r,quality:{pass:r.quality?.pass,template:r.quality?.template,model:r.quality?.model,issues:r.quality?.issues}})));
await check('recent_progress',db.from('agent_ops_jobs').select('id,agent_id,status,error_code,checkpoint').in('agent_id',['research','enquiries']).order('created_at',{ascending:false}).limit(4),data=>data.map(r=>({...r,checkpoint:undefined,saved_steps:Object.keys(r.checkpoint || {}),cursors:Object.entries(r.checkpoint || {}).filter(([,v])=>v && typeof v==='object' && 'cursor' in v).map(([k,v])=>({step:k,cursor:v.cursor,total:v.records?.length}))})));
if(process.argv.includes('--compact')){
 const seen=new Set();report.checks.recent_runs=report.checks.recent_runs.filter(r=>{if(seen.has(r.agent_id))return false;seen.add(r.agent_id);return true;});
 report.checks.source_health={total:report.checks.source_health.length,failures:report.checks.source_health.filter(s=>s.last_error)};
}
console.log(JSON.stringify(report,null,2));
}
}
