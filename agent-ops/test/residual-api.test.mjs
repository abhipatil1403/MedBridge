import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mutate } from '../src/api.mjs';
import { residualScenario } from '../research/residual-scenarios.mjs';
import { prepareWorkflow, approveWorkflow } from '../src/review-renewal.mjs';
import { planReviewedWorkflow } from '../src/review-residual-adapter.mjs';
import { denseResidual } from '../research/residual-hybrid-scenarios.mjs';

test('authenticated planning API is bounded and never writes or executes modeled approvals',async()=>{
  const db=new Proxy({}, {get(){throw Error('Planner must not access live data or effects');}});
  const workflow=residualScenario(0).workflow;
  const result=await mutate(db,{}, {id:'residual-test'}, '/api/residual-plan',{workflow});
  assert.equal(result.can_execute,false);assert.equal(result.analysis_only,true);
  assert.equal(result.plan.status,'planned');
  const again=await mutate(db,{}, {id:'residual-test'}, '/api/residual-plan',{workflow});
  assert(again.plan.stats.reusedComponents>0);
  await assert.rejects(()=>mutate(db,{}, {id:'residual-test'}, '/api/residual-plan',{}));
});

test('existing review engine bridge preserves current effect approvals and disables stale computation',()=>{
  const contract=residualScenario(0).workflow;
  const source=approveWorkflow(prepareWorkflow({facts:contract.facts,actions:contract.actions.map(a=>({id:a.id,effect:a.effect,
    computeKeys:a.evidenceKeys,reviewKeys:a.evidenceKeys,guards:a.guards.map(g=>({op:'eq',key:g.key,value:g.value}))}))}),
    contract.actions.map(a=>a.id),{reviewer:'human',now:1000});
  let result=planReviewedWorkflow(source,contract,{now:1000});
  assert.equal(result.plan.status,'planned');assert.equal(result.plan.requiresHumanReview,false);
  source.facts.record1++;
  result=planReviewedWorkflow(source,contract,{now:1000});
  assert(!result.plan.actions.includes('record1'));
  source.actions[0].approval.consumed=true;
  assert.throws(()=>planReviewedWorkflow(source,contract,{now:1000}),/authoritative outcome history/);
});

test('interactive API awaits dense solver fallback and still cannot execute or write approvals',async()=>{
  const db=new Proxy({}, {get(){throw Error('Analysis must not access live data');}});
  const result=await mutate(db,{}, {id:'dense-api-test'}, '/api/residual-plan',{workflow:denseResidual(12,'multiple_resources',1)});
  assert.equal(result.plan.status,'planned');assert.equal(result.plan.stats.backendStrategy,'node_milp_full');
  assert.equal(result.analysis_only,true);assert.equal(result.can_execute,false);assert.equal(result.authority_source,'request_assertions');
});
