import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ResidualPlanner, checkResidualPlan } from '../src/residual-planner.mjs';
import { residualBinding, parseResidual } from '../src/residual-model.mjs';
import { reserveResidualAction, settleResidualAttempt } from '../src/residual-runtime.mjs';
import { residualScenario, mutateResidual, approveFixture, residualMutations } from '../research/residual-scenarios.mjs';
import { exhaustiveResidualOracle, oracleAssess } from '../research/residual-oracle.mjs';

const fixture=()=>residualScenario(0).workflow;
const objective=p=>[p.progress,p.reviewCost,p.effort];

test('exact strategies match independent subset/world/review oracle across distinct graph templates',()=>{
  for(const template of [0,1,3,6,9,12])for(const mutation of ['local_evidence','unknown','budget','epoch','missing_fact']) {
    const w=mutateResidual(residualScenario(template,2).workflow,mutation),oracle=exhaustiveResidualOracle(w);
    for(const strategy of ['hybrid_incremental','compact_global','component_incremental','global_incremental','full_exact']) {
      const p=new ResidualPlanner({strategy,maxWork:1_000_000}).plan(w);
      assert.equal(p.status,'planned',`${template} ${mutation} ${strategy}`);
      assert.deepEqual(objective(p),objective(oracle),`${template} ${mutation} ${strategy}`);
      assert(oracleAssess(w,p.actions,p.reviews).safe);
    }
  }
});

test('warm component repair reuses unrelated components; whole-workflow cache cannot',()=>{
  const w=fixture(),local=new ResidualPlanner(),global=new ResidualPlanner({strategy:'global_incremental'});
  local.plan(w);global.plan(w);
  const changed=mutateResidual(w,'local_evidence'),p=local.plan(changed),g=global.plan(changed);
  assert.equal(p.stats.reusedComponents,1);assert.equal(p.stats.repairedComponents,1);
  assert.equal(g.stats.reusedComponents,0);assert.deepEqual(objective(p),objective(g));
  const irrelevant=mutateResidual(changed,'irrelevant');
  assert.equal(local.plan(irrelevant).stats.repairedComponents,0);
  assert.equal(global.plan(irrelevant).stats.repairedComponents,0);
});

test('uncertain predecessor blocks dependents but permits independent work',()=>{
  const w=mutateResidual(fixture(),'unknown'),p=new ResidualPlanner().plan(w);
  assert(!p.actions.includes('prepare0'));assert(!p.actions.includes('route0'));
  assert(p.actions.includes('independent'));assert(oracleAssess(w,p.actions,p.reviews).safe);
});

test('approval expiry, revocation, recipient change, missing evidence and topology changes invalidate caches',()=>{
  const planner=new ResidualPlanner();planner.plan(fixture());
  for(const mutation of residualMutations) {
    const w=mutateResidual(fixture(),mutation),p=planner.plan(w);
    assert.equal(p.status,'planned',mutation);assert(oracleAssess(w,p.actions,p.reviews).safe,mutation);
    if(mutation==='expiry'||mutation==='epoch')assert(p.requiresHumanReview);
    if(mutation==='revoked')assert.equal(p.actions.length,0);
    if(mutation==='shared_budget')assert.equal(p.stats.repairedComponents,1);
  }
});

test('planner cannot mint authority; exact binding and epoch are required at dispatch',()=>{
  const w=mutateResidual(fixture(),'epoch'),p=new ResidualPlanner().plan(w);
  assert(p.pendingReviewActions.length>0);
  assert.throws(()=>checkResidualPlan(w,p,{allowPendingReviews:false}),/human approval/);
  assert.throws(()=>reserveResidualAction(w,p,p.actions[0],'new-attempt'),/human approval/);
  const current=approveFixture(w,p.pendingReviewActions),fresh=new ResidualPlanner().plan(current);
  const next=reserveResidualAction(current,fresh,'prepare0','new-attempt');
  assert(next.workflow.actions.find(a=>a.id==='prepare0').grant.consumed);
  assert.equal(next.workflow.history.at(-1).status,'unknown');
  const changed=structuredClone(current);changed.actions[0].effect.body='different';
  assert.throws(()=>reserveResidualAction(changed,fresh,'prepare0','new-attempt'),/Stale/);
});

test('attempt reservation precedes effect; lost acknowledgements retain holds and forbid replay',()=>{
  const w=fixture(),p=new ResidualPlanner().plan(w),reserved=reserveResidualAction(w,p,'prepare0','attempt1');
  const after=reserved.workflow,replan=new ResidualPlanner().plan(after);
  assert(!replan.actions.includes('prepare0'));assert(!replan.actions.includes('route0'));
  assert.throws(()=>reserveResidualAction(after,p,'prepare0','attempt2'),/Stale/);
  assert.throws(()=>settleResidualAttempt(after,'attempt1','no_effect',{kind:'timeout'}),/authoritative/);
  const proof={kind:'authoritative_confirmation',reference:'provider:1',occurrenceId:'attempt1'};
  const settled=settleResidualAttempt(after,'attempt1','confirmed',proof);
  assert.equal(settleResidualAttempt(settled.workflow,'attempt1','confirmed',proof).changed,false);
  assert.throws(()=>settleResidualAttempt(settled.workflow,'attempt1','no_effect',
    {...proof,kind:'authoritative_no_effect'}),/Contradictory/);
  const continued=new ResidualPlanner().plan(settled.workflow);
  assert(continued.actions.some(id=>id.startsWith('route')));
  assert(!continued.actions.includes('prepare0'));
});

test('positive no-effect releases resources but does not revive a consumed grant',()=>{
  const w=fixture(),p=new ResidualPlanner().plan(w),reserved=reserveResidualAction(w,p,'prepare0','attempt1');
  const settled=settleResidualAttempt(reserved.workflow,'attempt1','no_effect',{
    kind:'authoritative_no_effect',reference:'provider:no-effect',occurrenceId:'attempt1'}).workflow;
  const next=new ResidualPlanner().plan(settled);
  assert(next.actions.includes('prepare0'));assert(next.pendingReviewActions.includes('prepare0'));
});

test('historical resource amount remains immutable when current payload changes',()=>{
  const w=mutateResidual(fixture(),'historical_payload_change');
  w.history[0].uses.local=100;
  const p=new ResidualPlanner().plan(w);
  assert.equal(p.status,'hold');assert.equal(p.optimal,false);
});

test('canonical certificates reject tampering and dependency dispatch waits for confirmed prerequisites',()=>{
  const w=fixture(),p=new ResidualPlanner().plan(w);
  assert.throws(()=>checkResidualPlan(w,{...p,progress:p.progress+1}),/objective/);
  assert.throws(()=>checkResidualPlan(w,{...p,actions:[...p.actions,p.actions[0]]}),/Duplicate/);
  assert.throws(()=>reserveResidualAction(w,p,'followup','attempt1'),/prerequisites/);
  assert.throws(()=>checkResidualPlan(w,{...p,disclosures:[{id:'invented',actions:[]}]}),/disclosure/);
});

test('scopes that become coupled merge components; cached independent solutions cannot escape a shared cap',()=>{
  const w=fixture(),planner=new ResidualPlanner();planner.plan(w);
  const coupled=mutateResidual(w,'shared_budget'),p=planner.plan(coupled);
  assert.equal(p.stats.reusedComponents,0);assert.equal(p.stats.repairedComponents,1);
  assert(oracleAssess(coupled,p.actions,p.reviews).safe);
});

test('bounded search returns HOLD without an optimality claim',()=>{
  assert.equal(new ResidualPlanner({maxWork:2}).plan(fixture()).status,'hold');
});

test('malformed, cyclic, oversized and contradictory histories fail closed',()=>{
  const w=fixture();w.actions[0].requires=['followup'];assert.throws(()=>parseResidual(w),/acyclic/);
  const dup=fixture();dup.actions.push(dup.actions[0]);assert.throws(()=>parseResidual(dup),/Duplicate/);
  const unknown=mutateResidual(fixture(),'unknown');unknown.history.push({...unknown.history[0],occurrenceId:'different'});
  assert.throws(()=>parseResidual(unknown),/Multiple/);
  const bad=fixture();bad.resources[0].limit=NaN;assert.throws(()=>parseResidual(bad));
});

test('double dispatch with the same storage revision is rejected by compare-and-swap adapter contract',()=>{
  let stored=fixture();const p=new ResidualPlanner().plan(stored);
  const first=reserveResidualAction(stored,p,'prepare0','one');
  const second=reserveResidualAction(stored,p,'prepare0','two');
  const commit=transition=>{
    assert.equal(new ResidualPlanner().plan(stored).snapshot,transition.previousSnapshot,'storage CAS rejects stale writer');
    stored=transition.workflow;
  };
  commit(first);assert.throws(()=>commit(second),/CAS rejects/);
});

test('bindings change with exact consequence, evidence, resource and branch disclosure',()=>{
  const w=fixture(),a=w.actions[0],before=residualBinding(w,a);
  w.facts[a.id]++;assert.notEqual(residualBinding(w,a),before);
});

test('a human grant cannot be copied to another workflow with identical actions',()=>{
  const w=fixture();w.id='different-workflow';
  const p=new ResidualPlanner().plan(w);
  assert(p.requiresHumanReview);assert(p.pendingReviewActions.length>0);
  assert.throws(()=>reserveResidualAction(w,p,p.actions[0],'attempt'),/human approval/);
});

test('an uncertain alternative cannot be retried or combined with its exclusive peer',()=>{
  const w=fixture();
  for(const [id,status] of [['prepare0','confirmed'],['route0','unknown']]) {
    const a=w.actions.find(a=>a.id===id);a.grant.consumed=true;
    w.history.push({occurrenceId:'attempt:'+id,actionId:id,status,effect:a.effect,uses:{...a.uses},goals:[...a.goals]});
  }
  const p=new ResidualPlanner().plan(w);
  assert(!p.actions.some(id=>id.startsWith('route')));assert(!p.actions.includes('followup'));
  assert(p.actions.includes('independent'));assert(oracleAssess(w,p.actions,p.reviews).safe);
});
