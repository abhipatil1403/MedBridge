import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ResidualPlanner, checkResidualPlan } from '../src/residual-planner.mjs';
import { HybridResidualPlanner } from '../src/residual-hybrid.mjs';
import { residualStress, approveFixture } from '../research/residual-scenarios.mjs';
import { parseResidual } from '../src/residual-model.mjs';
import { residualRandom, denseResidual } from '../research/residual-hybrid-scenarios.mjs';
import { exhaustiveResidualOracle, oracleAssess } from '../research/residual-oracle.mjs';

const objective=p=>[p.progress,p.reviewCost,p.effort];
test('compact bounds match the independent exhaustive oracle on 100 varied finite DAGs',()=>{
  for(let seed=1;seed<=100;seed++) {
    const w=residualRandom(seed),oracle=exhaustiveResidualOracle(w);
    for(const strategy of ['hybrid_incremental','compact_global']) {
      const p=new ResidualPlanner({strategy,maxWork:1_000_000}).plan(w);
      if(!oracle){assert.equal(p.status,'hold');continue;}
      assert.equal(p.status,'planned',`${seed}/${strategy}`);
      assert.deepEqual(objective(p),objective(oracle),`${seed}/${strategy}`);
      assert(oracleAssess(w,p.actions,p.reviews).safe);
    }
  }
});

test('fully coupled 12 through 48 actions no longer hit the legacy enumerator limit',()=>{
  for(const size of [12,16,24,32,48]) {
    const w=residualStress(size,true),planner=new ResidualPlanner();
    let p=planner.plan(w);assert.equal(p.status,'planned');assert.equal(p.progress,size);
    assert(p.stats.engines.includes('compact_branch_bound'));
    w.facts.task0++;p=planner.plan(w);
    assert.equal(p.status,'planned');assert.equal(p.progress,size);assert.equal(p.reviewCost,1);
    assert(p.stats.warmAccepted>0);assert(oracleAssess(w,p.actions,p.reviews).safe);
  }
});

test('scarce shared budget uses an admissible bound rather than enumerating every subset',()=>{
  const w=denseResidual(48,'scarce'),p=new ResidualPlanner().plan(w);
  assert.equal(p.status,'planned');assert.equal(p.progress,w.resources[0].limit);
  assert(p.stats.searchNodes<500);assert(oracleAssess(w,p.actions,p.reviews).safe);
});

test('a changed prefix or revoked authority cannot reuse the old incumbent as approval',()=>{
  const w=residualStress(24,true),planner=new ResidualPlanner();planner.plan(w);
  w.authority.epoch++;
  let p=planner.plan(w);assert.equal(p.status,'planned');assert(p.pendingReviewActions.length>0);
  assert.throws(()=>checkResidualPlan(w,p,{allowPendingReviews:false}),/human approval/);
  w.authority.active=false;p=planner.plan(w);assert.equal(p.actions.length,0);
});

test('dense search exhaustion still returns HOLD without an unchecked or optimal plan',()=>{
  assert.equal(new ResidualPlanner({maxWork:3}).plan(residualStress(24,true)).status,'hold');
});

test('integer outward rounding handles near-equal ratios and large integer weights',()=>{
  const w=residualRandom(44);
  w.goals.forEach((g,i)=>g.weight=1_000_000_000-i);
  w.actions.forEach((a,i)=>{a.uses.r0=999_999_990+i;a.effort=999_999_990+8-i;});
  w.resources[0].limit=1_000_000_000;
  const p=new ResidualPlanner({strategy:'compact_global'}).plan(w),oracle=exhaustiveResidualOracle(w);
  assert.equal(p.status,'planned');assert.deepEqual(objective(p),objective(oracle));
});

test('adaptive planner routes hard shared resources to Node HiGHS and checks the result',async()=>{
  const w=denseResidual(48,'multiple_resources',101),planner=new HybridResidualPlanner();
  try {
    const p=await planner.plan(w);
    assert.equal(p.status,'planned');assert.equal(p.stats.route,'multiple_binding_resources');
    assert.equal(p.stats.backendStrategy,'node_milp_full');assert(oracleAssess(w,p.actions,p.reviews).safe);
  } finally {await planner.close();}
});

test('native search-limit fallback is exact and never fabricates approval',async()=>{
  const w=residualStress(24,true);w.authority.epoch++;
  const planner=new HybridResidualPlanner({maxWork:3});
  try {
    const p=await planner.plan(w);
    assert.equal(p.status,'planned');assert.equal(p.progress,24);assert.equal(p.stats.route,'native_search_limit');
    assert(p.requiresHumanReview);assert.throws(()=>checkResidualPlan(w,p,{allowPendingReviews:false}),/human approval/);
  } finally {await planner.close();}
});

test('invalidated dense incumbents are rechecked after budget and recipient changes',async()=>{
  const w=denseResidual(24,'multiple_resources'),planner=new HybridResidualPlanner();
  try {
    await planner.plan(w);w.resources[0].limit=0;w.actions[0].effect.to='different-recipient';
    const p=await planner.plan(w);assert.equal(p.status,'planned');
    assert.equal(p.progress,0);assert(oracleAssess(w,p.actions,p.reviews).safe);
  } finally {await planner.close();}
});

test('resource names cannot read inherited JavaScript properties as quantities',()=>{
  for(const name of ['constructor','toString','hasOwnProperty']) {
    let w=residualStress(8,false);w.resources[1].id=name;
    for(const a of w.actions)if(Object.hasOwn(a.uses,'budget1')){a.uses[name]=a.uses.budget1;delete a.uses.budget1;}
    w=approveFixture(w);
    const p=new ResidualPlanner({strategy:'compact_global'}).plan(w);
    assert.equal(p.status,'planned');assert.equal(p.progress,8);assert(oracleAssess(w,p.actions,p.reviews).safe);
  }
  const reserved=residualStress(8,false);reserved.resources[0].id='__proto__';
  assert.throws(()=>parseResidual(reserved),/Reserved identifier/);
});

test('known development counterexample exhausts normal native budget but exact fallback succeeds',async()=>{
  const w=denseResidual(48,'multiple_resources',1);
  assert.equal(new ResidualPlanner({strategy:'compact_global'}).plan(w).status,'hold');
  const planner=new HybridResidualPlanner();
  try {const p=await planner.plan(w);assert.equal(p.status,'planned');assert(oracleAssess(w,p.actions,p.reviews).safe);}
  finally {await planner.close();}
});
