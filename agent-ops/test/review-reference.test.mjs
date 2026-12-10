import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewRenewal,consumeAction,prepareWorkflow,approveWorkflow} from '../src/review-renewal.mjs';
import {scenario,domains,mutations} from '../research/scenarios.mjs';
test('finite reference scenarios agree on regeneration, renewal and blocked execution across domains',()=>{
 for(const domain of domains)for(const mutation of mutations)for(let seed=1;seed<=8;seed++){
  const s=scenario(domain,mutation,seed),r=reviewRenewal(s.current,{now:1000});
  const ids=predicate=>r.filter(predicate).map(x=>x.id).sort();
  assert.deepEqual(ids(x=>x.regenerate),[...s.expected.regenerate].sort(),domain+':'+mutation+' rebuild');
  assert.deepEqual(ids(x=>x.blocked),[...s.expected.blocked].sort(),domain+':'+mutation+' blocked');
  // Blocked records need no new human decision until their source guard is fixed.
  const expectedUnsafe=[...new Set([...s.expected.regenerate,...s.expected.review,...s.expected.blocked])].sort();
  assert.deepEqual(ids(x=>x.regenerate||x.reviewRequired||x.blocked),expectedUnsafe,domain+':'+mutation+' renewal');
 }
});
test('guard definitions and malformed expiry cannot reuse approval',()=>{
 const s=scenario('care','irrelevant');
 s.current.actions[0].guards=[];
 assert.equal(reviewRenewal(s.current,{now:1000})[0].reviewRequired,true);
 s.current.actions[3].approval.expiresAt=null;
 assert.equal(reviewRenewal(s.current,{now:1000})[3].reviewRequired,true);
});
test('consuming one linked action does not itself discard an unchanged peer review',()=>{
 const s=scenario('care','irrelevant');
 const used=consumeAction(s.current,'estimate',{now:1000});
 assert.equal(reviewRenewal(used,{now:1000}).find(a=>a.id==='service').state,'preserved');
 assert.throws(()=>consumeAction(used,'estimate',{now:1000}),/Execution denied/);
});
test('transitive review cohorts cover peer computation-only inputs and missing peer evidence',()=>{
 const input={facts:{one:1,two:2,three:3},actions:['a','b','c'].map((id,i)=>({id,effect:{id},computeKeys:[['one','two','three'][i]],reviewKeys:[]})),constraints:[{id:'ab',actions:['a','b'],predicate:{op:'exists',key:'one'}},{id:'bc',actions:['b','c'],predicate:{op:'exists',key:'one'}}]};
 const w=approveWorkflow(prepareWorkflow(input),['a','b','c'],{reviewer:'human',now:1000});
 w.facts.three=4;
 assert.equal(reviewRenewal(w,{now:1000}).find(a=>a.id==='a').reviewRequired,true);
 delete w.facts.three;
 assert(reviewRenewal(w,{now:1000}).every(a=>a.blocked));
});
