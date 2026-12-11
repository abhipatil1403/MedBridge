// Targeted post-main regression, NOT an independent held-out performance study.
// Seed 1 was the development counterexample that motivated solver fallback.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {ResidualPlanner} from '../src/residual-planner.mjs';
import {HybridResidualPlanner} from '../src/residual-hybrid.mjs';
import {NodeResidualMILP} from '../src/residual-milp.mjs';
import {denseResidual} from '../research/residual-hybrid-scenarios.mjs';
import {startPythonBaseline} from '../research/residual-python.mjs';
import {oracleAssess} from '../research/residual-oracle.mjs';
const output=resolve(import.meta.dirname,'../research/results/residual-hybrid');
const main=JSON.parse(await readFile(resolve(output,'summary.json'),'utf8'));
for(const [file,hash] of Object.entries(main.sourceHashes))assert.equal(createHash('sha256').update(await readFile(resolve(import.meta.dirname,'..',file))).digest('hex'),hash,'Main experiment source changed: '+file);
const baseline=await startPythonBaseline('milp'),rows=[];
try {
  // Initialization is separate; no cold WASM/process time is hidden in a claim.
  await new NodeResidualMILP().plan(denseResidual(16,'multiple_resources',1));
  for(const seed of [1,101,307])for(let repeat=0;repeat<3;repeat++) {
    const w=denseResidual(48,'multiple_resources',seed),reference=await baseline.run(w);
    assert.equal(reference.status,'planned');
    const adaptive=new HybridResidualPlanner(),methods={compact_global:new ResidualPlanner({strategy:'compact_global'}),
      hybrid_adaptive:adaptive,node_milp_cached:new NodeResidualMILP({cacheResults:true})};
    const names=Object.keys(methods),offset=repeat%names.length;
    for(const strategy of [...names.slice(offset),...names.slice(0,offset)]) {
      const start=performance.now(),p=await methods[strategy].plan(w),latencyMs=performance.now()-start;
      if(p.status==='planned') {
        assert(oracleAssess(w,p.actions,p.reviews).safe);
        assert.deepEqual([p.progress,p.reviewCost,p.effort],[reference.progress,reference.reviewCost,reference.effort]);
      }
      rows.push({seed,repeat,strategy,status:p.status,latencyMs,route:p.stats?.route||null,
        progress:p.progress??null,reviewCost:p.reviewCost??null,effort:p.effort??null,reason:p.reason||null});
    }
    await adaptive.close();
  }
  const result={scope:'Targeted development regression plus two quantity controls; not independent new research evidence',
    sourceHashes:main.sourceHashes,nativeWork:250_000,seeds:[1,101,307],repeats:3,rows};
  await writeFile(resolve(output,'fallback-regression.json'),JSON.stringify(result,null,2)+'\n');
  console.table(rows);
} finally {baseline.close();}
