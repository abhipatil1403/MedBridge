import {performance} from 'node:perf_hooks';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {canonical,reviewRenewal,predicateKeys,evaluatePredicate} from '../src/review-renewal.mjs';
import {scenario,domains,mutations} from '../research/scenarios.mjs';
const output=resolve(import.meta.dirname,'../research/results');
const algorithms=['full_rebuild','record_cached','dependency_cached','local_only_ablation','ttl_only','proposed'];
const rows=[];
const changed=(a,b)=>{try{return canonical(a)!==canonical(b);}catch{return true;}};
function baseline(name,previous,current){
 const keys=new Set([...Object.keys(previous.facts),...Object.keys(current.facts)].filter(k=>changed(previous.facts[k],current.facts[k])));
 const policy=previous.policyVersion!==current.policyVersion;
 const result=current.actions.map((a,i)=>{
  const effect=changed(a.effect,previous.actions[i].effect),expired=a.approval.expiresAt<=1000;
  const guard=(a.guards||[]).flatMap(p=>predicateKeys(p)).some(k=>keys.has(k));
  const rebuild=a.computeKeys.some(k=>keys.has(k))||effect;
  return {id:a.id,regenerate:rebuild,reviewRequired:rebuild||policy||expired||guard||a.reviewKeys.some(k=>keys.has(k))};
 });
 if(name==='ttl_only')return result.map((r,i)=>({...r,regenerate:false,reviewRequired:current.actions[i].approval.expiresAt<=1000}));
 if(name==='full_rebuild'||name==='record_cached'){
  const any=keys.size>0||policy||result.some(r=>r.reviewRequired);
  return result.map(r=>({...r,regenerate:name==='full_rebuild'&&any||r.regenerate,reviewRequired:!!any}));
 }
 if(name==='dependency_cached')for(const a of current.actions){
  const r=result.find(x=>x.id===a.id);
  try{r.blocked=!(a.guards||[]).every(p=>evaluatePredicate(p,current.facts));}catch{r.blocked=true;}
 }
 if(name==='dependency_cached')for(const c of current.constraints||[]){
  let passes=false;try{passes=evaluatePredicate(c.predicate,current.facts);}catch{}
  if(!passes)for(const r of result.filter(r=>c.actions.includes(r.id)))r.blocked=true;
 }
 let again=true;
 while(again){again=false;
  for(const a of current.actions){const r=result.find(x=>x.id===a.id);if((a.parents||[]).some(id=>result.find(x=>x.id===id).regenerate)&&!r.regenerate){r.regenerate=true;r.reviewRequired=true;again=true;}
   if(name==='dependency_cached'&&(a.parents||[]).some(id=>result.find(x=>x.id===id).blocked)&&!r.blocked){r.blocked=true;again=true;}
  }
  if(name==='dependency_cached')for(const c of current.constraints||[]){
   const affected=predicateKeys(c.predicate).some(k=>keys.has(k))||c.actions.some(id=>result.find(r=>r.id===id).reviewRequired);
   if(affected)for(const r of result.filter(r=>c.actions.includes(r.id)))if(!r.reviewRequired){r.reviewRequired=true;again=true;}
  }
 }
 return result;
}
for(let seed=1;seed<=40;seed++)for(const domain of domains)for(const mutation of mutations){
 const s=scenario(domain,mutation,seed);
 const unsafe=new Set([...s.expected.regenerate,...s.expected.review,...s.expected.blocked]);
 for(const algorithm of algorithms){
  const start=performance.now();
  const decisions=algorithm==='proposed'?reviewRenewal(s.current,{now:1000}):baseline(algorithm,s.previous,s.current);
  const latency=performance.now()-start;
  const renewed=decisions.filter(r=>r.reviewRequired||r.regenerate||r.blocked).map(r=>r.id);
  const attempts=decisions.filter(r=>!renewed.includes(r.id)&&unsafe.has(r.id)).length;
  rows.push({seed,domain,mutation,algorithm,actions:decisions.length,renewals:renewed.length,
   regenerations:decisions.filter(r=>r.regenerate).length,
   unnecessaryRenewals:renewed.filter(id=>!unsafe.has(id)).length,
   staleExecutionAttempts:attempts,guardBlockedAttempts:attempts,invalidCommits:0,latencyMs:latency});
 }
}
const summary=algorithms.map(algorithm=>{
 const samples=rows.filter(r=>r.algorithm===algorithm),n=samples.length;
 const sum=k=>samples.reduce((a,r)=>a+r[k],0);
 const lat=samples.map(r=>r.latencyMs).sort((a,b)=>a-b);
 return {algorithm,scenarios:n,renewals:sum('renewals'),regenerations:sum('regenerations'),unnecessaryRenewals:sum('unnecessaryRenewals'),staleExecutionAttempts:sum('staleExecutionAttempts'),guardBlockedAttempts:sum('guardBlockedAttempts'),invalidCommits:0,p50LatencyMs:lat[Math.floor(n*.5)],p95LatencyMs:lat[Math.floor(n*.95)]};
});
// Paired differences per seed, with a descriptive normal-approximation interval.
const paired=algorithms.filter(a=>a!=='proposed').map(algorithm=>{
 const differences=Array.from({length:40},(_,i)=>{
  const seed=i+1, total=a=>rows.filter(r=>r.seed===seed&&r.algorithm===a).reduce((n,r)=>n+r.unnecessaryRenewals,0);
  return total(algorithm)-total('proposed');
 });
 const mean=differences.reduce((a,b)=>a+b,0)/40;
 const se=Math.sqrt(differences.reduce((n,x)=>n+(x-mean)**2,0)/39/40);
 return {algorithm,meanAvoidedUnnecessaryRenewalsPerSeed:mean,descriptive95Interval:[mean-1.96*se,mean+1.96*se]};
});
mkdirSync(output,{recursive:true});
const metadata={generatedAt:new Date().toISOString(),node:process.version,platform:process.platform,seeds:40,domains,mutations,
 scope:'Synthetic single-change fixtures; domain labels share one graph, not independent real datasets. No human-time, clinical, API-cost or production claims.',
 guardModel:'Every strategy uses the same idealized fresh reference commit guard. invalidCommits=0 is by construction, not an empirical database concurrency result.',summary,paired};
writeFileSync(resolve(output,'summary.json'),JSON.stringify(metadata,null,2)+'\n');
const columns=Object.keys(rows[0]);writeFileSync(resolve(output,'samples.csv'),columns.join(',')+'\n'+rows.map(r=>columns.map(k=>r[k]).join(',')).join('\n')+'\n');
writeFileSync(resolve(output,'summary.md'),'# Synthetic review renewal benchmark\n\n'+metadata.scope+'\n\n'+metadata.guardModel+'\n\n| Strategy | Renewals | Rebuilds | Unnecessary renewals | Stale attempts blocked |\n|---|---:|---:|---:|---:|\n'+summary.map(r=>`| ${r.algorithm} | ${r.renewals} | ${r.regenerations} | ${r.unnecessaryRenewals} | ${r.guardBlockedAttempts} |`).join('\n')+'\n\nDependency-cached is a strong comparator. A tie is evidence against a claimed algorithmic advantage. These synthetic results do not establish publication novelty. See REVIEW-RENEWAL.md for assumptions and limitations.\n');
console.table(summary);console.log('Wrote research/results/summary.json, summary.md and samples.csv');
