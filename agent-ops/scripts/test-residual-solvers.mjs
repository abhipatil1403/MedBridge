import assert from 'node:assert/strict';
import { startPythonBaseline } from '../research/residual-python.mjs';
import { residualScenario, residualStress, mutateResidual, residualMutations, approveFixture } from '../research/residual-scenarios.mjs';
import { exhaustiveResidualOracle, oracleAssess } from '../research/residual-oracle.mjs';
import { ResidualPlanner } from '../src/residual-planner.mjs';
import { HybridResidualPlanner } from '../src/residual-hybrid.mjs';
import { NodeResidualMILP } from '../src/residual-milp.mjs';
import { NodeResidualSMT, shutdownResidualSMT } from '../src/residual-smt.mjs';
import { residualRandom, denseResidual } from '../research/residual-hybrid-scenarios.mjs';

const workers=[];
const hybrid=new HybridResidualPlanner(),nodeMilp=new NodeResidualMILP(),nodeSMT=new NodeResidualSMT();
try {
  const milp=await startPythonBaseline('milp');workers.push(milp);
  const z3=await startPythonBaseline('z3');workers.push(z3);
  let cases=0;
  for(const template of [0,1,3,6,9,12])for(const mutation of residualMutations) {
    const w=mutateResidual(residualScenario(template,2).workflow,mutation);
    const reference=exhaustiveResidualOracle(w);
    const solutions=[new ResidualPlanner().plan(w),new ResidualPlanner({strategy:'compact_global'}).plan(w),
      await hybrid.plan(w),await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w),await z3.run(w,'z3_full'),await z3.run(w,'z3_incremental')];
    for(const result of solutions) {
      assert.equal(result.status,'planned',`${template}/${mutation}`);
      assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort],`${template}/${mutation}`);
    }
    cases++;
  }
  // Multiple unresolved outcomes, shared resources, AND joins and competing
  // branches exercise the independent all-world and compact solver encodings.
  for(let seed=1;seed<=24;seed++) {
    const w=residualScenario(6,seed).workflow;
    for(const id of ['prepare0','record0']) {
      const a=w.actions.find(a=>a.id===id);a.grant.consumed=true;
      w.history.push({occurrenceId:'u:'+id,actionId:id,status:'unknown',effect:a.effect,uses:{...a.uses},goals:[...a.goals]});
    }
    w.resources.find(r=>r.id==='records').limit=1+seed%4;
    const reference=exhaustiveResidualOracle(w);
    for(const result of [new ResidualPlanner().plan(w),await hybrid.plan(w),await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w),await z3.run(w,'z3_incremental')]) {
      assert.equal(result.status,'planned');assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort]);
    }
    cases++;
  }
  const punctuation=approveFixture({version:'residual-approval/1',id:'scope-test',now:1000,
    authority:{active:true,epoch:1},facts:{x1:1,x2:1},
    actions:[{id:'a:b',effect:{to:'synthetic'},evidenceKeys:['x1'],uses:{c:3},goals:['g0']},
      {id:'a',effect:{to:'synthetic'},evidenceKeys:['x2'],uses:{'b:c':2},goals:['g1']}],
    goals:[{id:'g0',weight:1},{id:'g1',weight:1}],resources:[{id:'c',limit:2},{id:'b:c',limit:3}],
    reviews:[{id:'r0',actions:['a:b'],cost:1},{id:'r1',actions:['a'],cost:1}],mutex:[],history:[]});
  for(const foreign of [false,true]) {
    const w=structuredClone(punctuation);if(foreign)w.id='different-scope';
    const reference=exhaustiveResidualOracle(w);
    for(const result of [new ResidualPlanner().plan(w),await hybrid.plan(w),await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w),await z3.run(w,'z3_incremental')]) {
      assert.equal(result.status,'planned');assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort]);
    }
    cases++;
  }
  let wire=residualScenario(0).workflow;
  wire.facts.record1={decimal:1e-7,large:1e20,'\u{10000}':1,'\ue000':2};
  wire=approveFixture(wire);
  for(const changed of [false,true]) {
    const w=structuredClone(wire);if(changed)w.facts.record1.decimal=2e-7;
    const reference=exhaustiveResidualOracle(w);
    for(const result of [new ResidualPlanner().plan(w),await hybrid.plan(w),await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w),await z3.run(w,'z3_incremental')]) {
      assert.equal(result.status,'planned');assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort]);
    }
    cases++;
  }
  for(let seed=1001;seed<=1048;seed++) {
    const w=residualRandom(seed),reference=exhaustiveResidualOracle(w);
    for(const result of [await hybrid.plan(w),new ResidualPlanner({strategy:'compact_global'}).plan(w),
      await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w)]) {
      if(!reference){assert.equal(result.status,'hold');continue;}
      assert.equal(result.status,'planned');assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort],`held-out ${seed}`);
    }
    cases++;
  }
  for(const kind of ['scarce','weighted','overlap','uncertain','joins','multiple_resources'])for(const size of [12,24,48]) {
    const w=denseResidual(size,kind,101),reference=await milp.run(w);
    for(const result of [await hybrid.plan(w),await nodeMilp.plan(w)]) {
      assert.equal(reference.status,'planned',`${kind}/${size}`);assert.equal(result.status,'planned',`${kind}/${size}: ${result.reason}`);
      assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort],`${kind}/${size}`);
    }
    cases++;
  }
  for(const name of ['constructor','toString','hasOwnProperty']) {
    let w=residualStress(8,false);w.resources[1].id=name;
    for(const a of w.actions)if(Object.hasOwn(a.uses,'budget1')){a.uses[name]=a.uses.budget1;delete a.uses.budget1;}
    w=approveFixture(w);const reference=exhaustiveResidualOracle(w);
    for(const result of [await hybrid.plan(w),await nodeMilp.plan(w),await nodeSMT.plan(w),await milp.run(w)]) {
      assert.equal(result.status,'planned');assert(oracleAssess(w,result.actions,result.reviews).safe);
      assert.deepEqual([result.progress,result.reviewCost,result.effort],[reference.progress,reference.reviewCost,reference.effort]);
    }
    cases++;
  }
  console.log(JSON.stringify({passed:true,cases,solvers:workers.map(w=>w.ready)},null,2));
} finally {workers.forEach(w=>w.close());await hybrid.close();await shutdownResidualSMT();}
