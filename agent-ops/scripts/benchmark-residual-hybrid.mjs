import {performance} from 'node:perf_hooks';
import {mkdir,writeFile,readFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {cpus,platform,arch} from 'node:os';
import {createHash} from 'node:crypto';
import {ResidualPlanner,certifyResidualSolution} from '../src/residual-planner.mjs';
import {HybridResidualPlanner} from '../src/residual-hybrid.mjs';
import {NodeResidualMILP} from '../src/residual-milp.mjs';
import {NodeResidualSMT,shutdownResidualSMT} from '../src/residual-smt.mjs';
import {residualScenario,residualStress,mutateResidual,residualMutations} from '../research/residual-scenarios.mjs';
import {denseResidual} from '../research/residual-hybrid-scenarios.mjs';
import {startPythonBaseline} from '../research/residual-python.mjs';
import {oracleAssess} from '../research/residual-oracle.mjs';

const args=process.argv.slice(2);
for(let i=0;i<args.length;i+=2)if(!['--seeds','--repeats'].includes(args[i]))throw Error('Unknown argument '+args[i]);
const option=(key,value)=>{const at=args.indexOf(key),n=at<0?value:Number(args[at+1]);
  if(!Number.isSafeInteger(n)||n<1||n>5)throw Error('Invalid '+key);return n;};
const seeds=option('--seeds',2),repeats=option('--repeats',2),timeoutMs=5000;
process.env.RESIDUAL_SOLVER_TIMEOUT_MS=String(timeoutMs);
const strategies=['component_incremental','global_incremental','compact_global','hybrid_incremental','hybrid_adaptive',
  'node_milp_full','node_milp_cached','node_pb_incremental','milp_full','z3_incremental'];
const rows=[],failures=[],unresolvedReferences=[],workers=[];
const output=resolve(import.meta.dirname,'../research/results/residual-hybrid');
const median=v=>{if(!v.length)return null;const a=[...v].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
const same=(a,b)=>a.progress===b.progress&&a.reviewCost===b.reviewCost&&a.effort===b.effort;
let trialNumber=0;
const nodePB=new NodeResidualSMT({timeoutMs});
await mkdir(output,{recursive:true});
await writeFile(resolve(output,'samples.ndjson'),'');
await writeFile(resolve(output,'run-status.json'),JSON.stringify({status:'running',startedAt:new Date().toISOString(),seeds,repeats}));
try {
  const started=performance.now(),pythonMILP=await startPythonBaseline('milp');workers.push(pythonMILP);
  const pythonZ3=await startPythonBaseline('z3');workers.push(pythonZ3);
  const warm=residualScenario(0).workflow;
  await pythonMILP.run(warm);await pythonZ3.run(warm,'z3_incremental');
  await new NodeResidualMILP({timeoutMs}).plan(warm);await nodePB.plan(warm);
  const setupMs=performance.now()-started;

  async function trial(base,updated,context) {
    const native=new Map(strategies.slice(0,4).map(strategy=>[strategy,new ResidualPlanner({strategy,maxWork:250_000})]));
    const adaptive=new HybridResidualPlanner({maxWork:250_000,solverTimeoutMs:timeoutMs});
    const milp=new NodeResidualMILP({timeoutMs}),cached=new NodeResidualMILP({timeoutMs,cacheResults:true});
    try {
      for(const [mutation,w] of [['prime',base],...updated]) {
        const rowStart=rows.length;
        const phase=mutation==='prime'?'prime':'update',offset=trialNumber++%strategies.length;
        const sequence=[...strategies.slice(offset),...strategies.slice(0,offset)],results=new Map();
        for(const strategy of sequence) {
          const start=performance.now();let result;
          if(native.has(strategy))result=native.get(strategy).plan(w);
          else if(strategy==='hybrid_adaptive')result=await adaptive.plan(w);
          else if(strategy==='node_milp_full')result=await milp.plan(w);
          else if(strategy==='node_milp_cached')result=await cached.plan(w);
          else if(strategy==='node_pb_incremental')result=await nodePB.plan(w,{reset:phase==='prime'});
          else if(strategy==='milp_full')result=await pythonMILP.run(w);
          else result=await pythonZ3.run(w,phase==='prime'?'z3_incremental_reset':'z3_incremental');
          if(result.status==='planned'&&!result.snapshot)result=certifyResidualSolution(w,result,result.stats||{});
          const latencyMs=performance.now()-start;
          const checked=result.status==='planned'?oracleAssess(w,result.actions,result.reviews):null;
          if(result.status==='planned'&&(!checked.safe||!same(result,checked)))failures.push({...context,mutation,strategy,reason:'Independent safety/objective check failed'});
          if(context.suite==='main'&&result.status!=='planned')failures.push({...context,mutation,strategy,reason:'Unexpected main-suite HOLD: '+result.reason});
          results.set(strategy,result);
          rows.push({...context,mutation,phase,strategy,status:result.status,optimal:!!result.optimal,
            progress:result.progress??null,reviewCost:result.reviewCost??null,effort:result.effort??null,
            oracleSafe:!!checked?.safe,latencyMs,route:result.stats?.route||null,
            nodes:result.stats?.searchNodes||0,warmAccepted:result.stats?.warmAccepted||0,
            reusedComponents:result.stats?.reusedComponents||0,cacheHit:!!result.stats?.cacheHit,reason:result.reason||null});
        }
        const reference=results.get('milp_full');
        if(reference.status!=='planned')unresolvedReferences.push({...context,mutation});
        else for(const [strategy,p] of results)if(p.status==='planned'&&!same(p,reference))
          failures.push({...context,mutation,strategy,reason:'Completed optimum disagrees with independent Python MILP'});
        // Persist completed cases even if a solver or process later fails.
        await appendFile(resolve(output,'samples.ndjson'),rows.slice(rowStart).map(r=>JSON.stringify(r)).join('\n')+'\n');
      }
    } finally {await adaptive.close();}
  }

  for(let template=0;template<18;template++) {
    for(let seed=1;seed<=seeds;seed++)for(let repeat=0;repeat<repeats;repeat++) {
      const {workflow,split}=residualScenario(template,seed);
      await trial(workflow,residualMutations.map(m=>[m,mutateResidual(workflow,m)]),
        {suite:'main',caseId:'template'+template,template,seed,repeat,split});
    }
    console.log(`Main template ${template+1}/18`);
  }
  for(const size of [8,12,16,24,32,48])for(const coupled of [false,true])for(let repeat=0;repeat<repeats;repeat++) {
    const w=residualStress(size,coupled),changed=structuredClone(w);changed.facts.task0++;
    await trial(w,[['evidence',changed]],{suite:'scaling',caseId:`${size}:${coupled}`,template:null,size,coupled,seed:1,repeat,split:'regression'});
  }
  for(const kind of ['scarce','weighted','overlap','uncertain','joins','multiple_resources'])for(const size of [16,32,48]) {
    for(const seed of [101,307])for(let repeat=0;repeat<repeats;repeat++) {
      const w=denseResidual(size,kind,seed),changed=structuredClone(w);changed.facts.task0++;
      await trial(w,[['evidence',changed]],{suite:'dense',caseId:`${kind}:${size}`,template:null,kind,size,coupled:true,
        seed,repeat,split:seed===307?'heldout-quantities':'development'});
    }
    console.log(`Dense ${kind}/${size}`);
  }

  const summarize=data=>strategies.map(strategy=>{
    const all=data.filter(r=>r.strategy===strategy),solved=all.filter(r=>r.status==='planned');
    const times=solved.map(r=>r.latencyMs).sort((a,b)=>a-b);
    return {strategy,cases:all.length,solved:solved.length,holds:all.length-solved.length,
      unsafe:solved.filter(r=>!r.oracleSafe).length,medianSolvedMs:median(times),p95SolvedMs:times.length?times[Math.min(times.length-1,Math.floor(times.length*.95))]:null};
  });
  const updates=rows.filter(r=>r.phase==='update');
  const summary=Object.fromEntries(['main','scaling','dense'].map(suite=>[suite,summarize(updates.filter(r=>r.suite===suite))]));
  const groupSummaries=[...new Set(updates.map(r=>r.suite+'|'+r.caseId))].map(key=>{
    const data=updates.filter(r=>r.suite+'|'+r.caseId===key);return {case:key,summary:summarize(data)};
  });
  const paired=strategies.filter(s=>s!=='hybrid_adaptive').map(strategy=>{
    const groups=groupSummaries.map(g=>{
      const a=g.summary.find(s=>s.strategy==='hybrid_adaptive'),b=g.summary.find(s=>s.strategy===strategy);
      return a.solved===a.cases&&b.solved===b.cases?{case:g.case,ratio:a.medianSolvedMs/b.medianSolvedMs}:null;
    }).filter(Boolean);
    return {strategy,completedGroups:groups.length,medianPairedRatio:median(groups.map(g=>g.ratio)),groups};
  });
  const files=['src/residual-model.mjs','src/residual-planner.mjs','src/residual-compact.mjs','src/residual-hybrid.mjs','src/residual-milp.mjs','src/residual-smt.mjs',
    'src/residual-runtime.mjs','src/review-renewal.mjs','research/residual-oracle.mjs','research/residual-scenarios.mjs','research/residual-hybrid-scenarios.mjs',
    'research/residual-milp.py','research/residual-z3.py','research/residual-python.mjs','research/residual_wire.py','research/HYBRID-PROTOCOL.md',
    'research/residual-requirements.txt','scripts/benchmark-residual-hybrid.mjs','package.json','package-lock.json'];
  const sourceHashes={};for(const file of files)sourceHashes[file]=createHash('sha256').update(await readFile(resolve(import.meta.dirname,'..',file))).digest('hex');
  const lock=JSON.parse(await readFile(resolve(import.meta.dirname,'../package-lock.json'),'utf8'));
  const result={protocol:'residual-experiment/3',generatedAt:new Date().toISOString(),seeds,repeats,timeoutMs,nativeWork:250_000,setupMs,
    node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model,highsJS:lock.packages['node_modules/highs'].version,
    z3JS:lock.packages['node_modules/z3-solver'].version,nodeDependencyVersionSource:'package-lock.json',python:workers.map(w=>w.ready),summary,groupSummaries,paired,
    failures,unresolvedReferences,correctnessPassed:failures.length===0,sourceHashes};
  await mkdir(output,{recursive:true});await writeFile(resolve(output,'summary.json'),JSON.stringify(result,null,2)+'\n');
  const columns=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  const cell=value=>typeof value==='string'?'"'+value.replaceAll('"','""')+'"':JSON.stringify(value??null);
  await writeFile(resolve(output,'samples.csv'),columns.join(',')+'\n'+rows.map(r=>columns.map(k=>cell(r[k])).join(',')).join('\n')+'\n');
  const fmt=n=>n===null?'—':n.toFixed(3);
  const table=data=>'| Method | Solved/cases | HOLD | Median solved ms | p95 solved ms |\n|---|---:|---:|---:|---:|\n'+
    data.map(r=>`| ${r.strategy} | ${r.solved}/${r.cases} | ${r.holds} | ${fmt(r.medianSolvedMs)} | ${fmt(r.p95SolvedMs)} |`).join('\n');
  const text='# Hybrid residual planner experiment\n\nBounded synthetic evidence; no claim of a new general optimization algorithm or universal superiority.\n\n'+
    `Protocol v3. ${seeds} seeds, ${repeats} repeats. Initial priming is separate. Shared solver/WASM setup: ${fmt(setupMs)} ms. All external solver budgets: ${timeoutMs} ms.\n\n`+
    Object.entries(summary).map(([suite,data])=>'## '+suite+'\n\n'+table(data)).join('\n\n')+
    '\n\n## Coupled scaling updates\n\n| Actions | Legacy status / ms | Adaptive status / ms | Cached Node MILP status / ms | Node PB status / ms |\n|---|---|---|---|---|\n'+
    [8,12,16,24,32,48].map(size=>{
      const group=groupSummaries.find(g=>g.case===`scaling|${size}:true`);
      const cell=name=>{const r=group.summary.find(r=>r.strategy===name);return `${r.solved}/${r.cases} / ${fmt(r.medianSolvedMs)}`;};
      return `| ${size} | ${cell('component_incremental')} | ${cell('hybrid_adaptive')} | ${cell('node_milp_cached')} | ${cell('node_pb_incremental')} |`;
    }).join('\n')+
    `\n\nCorrectness disagreements/unsafe outputs: ${failures.length}. Unresolved independent references: ${unresolvedReferences.length}.\n\n`+
    'Medians cover solved cases only. Different completion sets are not comparable aggregate speed claims. Per-family results, common-completion group ratios, routes, raw samples, environment and source hashes are saved. The adaptive method shares its fallback with the Node MILP baseline and cannot claim a better optimum than that solver.\n';
  await writeFile(resolve(output,'summary.md'),text);
  await writeFile(resolve(output,'run-status.json'),JSON.stringify({status:failures.length?'failed-checks':'complete',finishedAt:new Date().toISOString(),rows:rows.length}));
  for(const [suite,data] of Object.entries(summary)){console.log(suite);console.table(data);}
  console.log(`Failures: ${failures.length}; output: ${output}`);if(failures.length)process.exitCode=1;
} catch(error) {
  await writeFile(resolve(output,'run-status.json'),JSON.stringify({status:'failed',error:error.message,completedRows:rows.length,at:new Date().toISOString()}));
  throw error;
} finally {workers.forEach(w=>w.close());await nodePB.close();await shutdownResidualSMT();}
