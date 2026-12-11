import { performance } from 'node:perf_hooks';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { cpus, platform, arch } from 'node:os';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { ResidualPlanner } from '../src/residual-planner.mjs';
import { startPythonBaseline } from '../research/residual-python.mjs';
import { oracleAssess } from '../research/residual-oracle.mjs';
import { residualScenario, mutateResidual, residualMutations, residualStress } from '../research/residual-scenarios.mjs';
import { digest } from '../src/review-renewal.mjs';

const args=process.argv.slice(2);
for(let i=0;i<args.length;i+=2)if(!['--seeds','--repeats'].includes(args[i]))throw Error('Unknown benchmark argument: '+args[i]);
const number=(flag,fallback)=>{
  const at=args.indexOf(flag),n=at<0?fallback:Number(args[at+1]);
  if(!Number.isSafeInteger(n)||n<1||n>10)throw Error(`Invalid ${flag}`);return n;
};
const seeds=number('--seeds',3),repeats=number('--repeats',3);
const strategies=['component_incremental','global_incremental','full_exact','fixed_action','milp_full','z3_full','z3_incremental'];
const exact=strategies.filter(s=>s!=='fixed_action');
const rows=[],failures=[],workers=[],stress=[];
const templateFingerprints=Array.from({length:18},(_,i)=>{
  const w=residualScenario(i).workflow;
  return digest({actions:w.actions.map(a=>({id:a.id,requires:a.requires,anyOf:a.anyOf,goals:a.goals,uses:Object.keys(a.uses)})),
    reviews:w.reviews.map(r=>r.actions),mutex:w.mutex});
});
if(new Set(templateFingerprints).size!==18)throw Error('Duplicate graph templates');
const output=resolve(import.meta.dirname,'../research/results/residual');
const median=values=>{const v=[...values].sort((a,b)=>a-b);return v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2;};
const quantile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))];
const same=(a,b)=>a.progress===b.progress&&a.reviewCost===b.reviewCost&&a.effort===b.effort;
const startup=performance.now();
try {
  const milp=await startPythonBaseline('milp');workers.push(milp);
  const z3=await startPythonBaseline('z3');workers.push(z3);
  const startupMs=performance.now()-startup;
  for(let template=0;template<18;template++) {
    for(let seed=1;seed<=seeds;seed++)for(let repeat=0;repeat<repeats;repeat++) {
      const fixture=residualScenario(template,seed),base=fixture.workflow;
      const planners=new Map(strategies.slice(0,4).map(strategy=>[strategy,new ResidualPlanner({strategy,maxWork:1_000_000})]));
      for(const mutation of ['prime',...residualMutations]) {
        const w=mutation==='prime'?base:mutateResidual(base,mutation);
        const offset=(template+seed+repeat+residualMutations.indexOf(mutation)+1)%strategies.length;
        const ordered=[...strategies.slice(offset),...strategies.slice(0,offset)];
        const results=new Map();
        for(const strategy of ordered) {
          const start=performance.now();let result;
          if(strategy==='milp_full')result=await milp.run(w);
          else if(strategy.startsWith('z3_'))result=await z3.run(w,mutation==='prime'&&strategy==='z3_incremental'?'z3_incremental_reset':strategy);
          else result=planners.get(strategy).plan(w);
          const latencyMs=performance.now()-start;
          const checked=result.status==='planned'?oracleAssess(w,result.actions,result.reviews):null;
          if(result.status!=='planned'||!checked?.safe||!same(result,checked))failures.push({template,seed,repeat,mutation,strategy,reason:result.reason||'Oracle/objective failure'});
          results.set(strategy,result);
          rows.push({template,seed,repeat,domain:fixture.domain,split:fixture.split,mutation,
            phase:mutation==='prime'?'prime':'update',strategy,status:result.status,
            progress:result.progress??0,reviewCost:result.reviewCost??0,effort:result.effort??0,
            oracleSafe:!!checked?.safe,latencyMs,workerMs:result.latencyMs??result.stats?.latencyMs??latencyMs,
            repairedComponents:result.stats?.repairedComponents??0,reusedComponents:result.stats?.reusedComponents??0,
            work:result.stats?.work??0,reusedProgram:!!result.reusedProgram});
        }
        const reference=results.get('milp_full');
        for(const strategy of exact)if(!same(results.get(strategy),reference))
          failures.push({template,seed,repeat,mutation,strategy,reason:'Exact methods disagree with independent MILP'});
      }
    }
    console.log(`Completed template ${template+1}/18`);
  }
  const summary=strategies.map(strategy=>{
    const samples=rows.filter(r=>r.strategy===strategy&&r.phase==='update'),sum=key=>samples.reduce((n,r)=>n+r[key],0);
    return {strategy,samples:samples.length,progress:sum('progress'),reviewCost:sum('reviewCost'),effort:sum('effort'),
      holds:samples.filter(r=>r.status!=='planned').length,unsafePlans:samples.filter(r=>r.status==='planned'&&!r.oracleSafe).length,
      medianMs:median(samples.map(r=>r.latencyMs)),p95Ms:quantile(samples.map(r=>r.latencyMs),.95),
      medianWorkerMs:median(samples.map(r=>r.workerMs))};
  });
  const pairs=Array.from({length:18},(_,template)=>{
    const subset=rows.filter(r=>r.template===template&&r.phase==='update');
    const times=Object.fromEntries(strategies.map(strategy=>[strategy,median(subset.filter(r=>r.strategy===strategy).map(r=>r.latencyMs))]));
    return {template,split:template%3===2?'heldout':'development',medianMs:times,
      ratioToIncrementalZ3:times.component_incremental/times.z3_incremental};
  });
  const heldout=pairs.filter(p=>p.split==='heldout');
  const mutationSummary=residualMutations.map(mutation=>({mutation,medianMs:Object.fromEntries(strategies.map(strategy=>
    [strategy,median(rows.filter(r=>r.phase==='update'&&r.mutation===mutation&&r.strategy===strategy).map(r=>r.latencyMs))]))}));
  for(const size of [8,12,16,24,32,48])for(const coupled of [false,true])for(let repeat=0;repeat<repeats;repeat++) {
    const base=residualStress(size,coupled),planner=new ResidualPlanner({strategy:'component_incremental',maxWork:250_000});
    for(const phase of ['prime','update']) {
      const w=structuredClone(base);if(phase==='update')w.facts.task0++;
      for(const strategy of ['component_incremental','z3_incremental']) {
        const start=performance.now();
        const result=strategy==='component_incremental'?planner.plan(w):await z3.run(w,phase==='prime'?'z3_incremental_reset':'z3_incremental');
        const latencyMs=performance.now()-start;
        const checked=result.status==='planned'?oracleAssess(w,result.actions,result.reviews):null;
        if(result.status==='planned'&&(!checked.safe||result.progress!==size||result.reviewCost!==(phase==='update'?1:0)))
          failures.push({size,coupled,repeat,phase,strategy,reason:'Stress correctness failure'});
        stress.push({size,coupled,repeat,phase,strategy,status:result.status,progress:result.progress??0,
          reviewCost:result.reviewCost??null,latencyMs,workerMs:result.latencyMs??result.stats?.latencyMs??latencyMs,reason:result.reason??null});
      }
    }
  }
  const sourceFiles=['src/residual-model.mjs','src/residual-planner.mjs','src/residual-runtime.mjs','research/residual-oracle.mjs',
    'research/residual-scenarios.mjs','research/residual-milp.py','research/residual-z3.py','research/residual-python.mjs',
    'research/RESIDUAL-PROTOCOL.md','scripts/benchmark-residual.mjs','src/review-renewal.mjs',
    'research/residual_wire.py',
    'research/residual-requirements.txt','package.json','package-lock.json'];
  const sourceHashes={};for(const file of sourceFiles)sourceHashes[file]=createHash('sha256').update(await readFile(resolve(import.meta.dirname,'..',file))).digest('hex');
  const metadata={protocol:'residual-experiment/2',generatedAt:new Date().toISOString(),seeds,repeats,
    templates:18,heldoutTemplates:6,updates:residualMutations,node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model,
    solvers:workers.map(w=>w.ready),startupMs,sourceHashes,summary,pairedTemplateMedians:pairs,
    medianPairedRatioToIncrementalZ3:median(pairs.map(p=>p.ratioToIncrementalZ3)),
    heldoutMedianPairedRatioToIncrementalZ3:median(heldout.map(p=>p.ratioToIncrementalZ3)),
    templateFingerprints,mutationSummary,stress,failures,correctnessPassed:failures.length===0,
    claim:'Synthetic bounded-model evidence only. Exact strategies must tie on objectives. Timing superiority does not establish research novelty.'};
  await mkdir(output,{recursive:true});
  await writeFile(resolve(output,'summary.json'),JSON.stringify(metadata,null,2)+'\n');
  const columns=Object.keys(rows[0]);await writeFile(resolve(output,'samples.csv'),columns.join(',')+'\n'+rows.map(r=>columns.map(k=>JSON.stringify(r[k])).join(',')).join('\n')+'\n');
  const fmt=n=>Number(n).toFixed(3);
  const text=`# Residual planner experiment\n\n${metadata.claim}\n\n${seeds} seeds × ${repeats} repeats × 18 graph templates × 14 updates. Six held-out templates. Initial priming is separate in samples.csv. Python startup: ${fmt(startupMs)} ms.\n\n`+
    '| Strategy | Progress | Review cost | Effort | HOLDs | Unsafe plans | Median ms | p95 ms |\n|---|---:|---:|---:|---:|---:|---:|---:|\n'+
    summary.map(r=>`| ${r.strategy} | ${r.progress} | ${r.reviewCost} | ${r.effort} | ${r.holds} | ${r.unsafePlans} | ${fmt(r.medianMs)} | ${fmt(r.p95Ms)} |`).join('\n')+
    `\n\nCorrectness checks: ${failures.length===0?'passed':`${failures.length} FAILURES`}. Component/Z3 incremental paired template-median latency ratio: ${fmt(metadata.medianPairedRatioToIncrementalZ3)}; held-out ratio: ${fmt(metadata.heldoutMedianPairedRatioToIncrementalZ3)} (below 1 favors components).\n\n`+
    '## Scaling stress (updates only)\n\n| Actions | Coupled | Component status | Component median ms | Z3 status | Z3 median ms |\n|---|---|---|---:|---|---:|\n'+
    [8,12,16,24,32,48].flatMap(size=>[false,true].map(coupled=>{
      const values=strategy=>stress.filter(r=>r.size===size&&r.coupled===coupled&&r.phase==='update'&&r.strategy===strategy);
      const a=values('component_incremental'),b=values('z3_incremental');
      return `| ${size} | ${coupled} | ${[...new Set(a.map(r=>r.status))].join('/')} | ${fmt(median(a.map(r=>r.latencyMs)))} | ${[...new Set(b.map(r=>r.status))].join('/')} | ${fmt(median(b.map(r=>r.latencyMs)))} |`;
    })).join('\n')+'\n\nHOLD is a search-limit outcome, not successful progress. Do not interpret a fast HOLD as a speed improvement.\n\n'+
    'These are local wall-clock measurements, including Python transport. Worker-only timings, paired template results, versions, source hashes and failures are in summary.json. No official ACG/Matoi reproduction, production trial or proof of publication novelty is claimed.\n';
  await writeFile(resolve(output,'summary.md'),text);
  console.table(summary);console.log(`Correctness failures: ${failures.length}. Results: ${output}`);
  if(failures.length)process.exitCode=1;
} finally {workers.forEach(w=>w.close());}
