import {prepareWorkflow,approveWorkflow} from '../src/review-renewal.mjs';
export const domains=['care','procurement','refunds'];
export function scenario(domain,mutation,seed=1){
 const facts={amount:100+seed%50,service:20,time:'09:00',note:'old',eligible:true,epoch:1,cancellations:[],limit:1000};
 const guard={op:'eq',key:'eligible',value:true};
 const input={facts,actions:[
  {id:'estimate',effect:{to:domain,body:'Prepared estimate'},computeKeys:['amount'],reviewKeys:['amount','epoch'],guards:[guard]},
  {id:'service',effect:{to:domain,body:'Prepared service'},computeKeys:['service'],reviewKeys:['service','epoch'],guards:[guard]},
  {id:'combined',effect:{to:domain,body:'Prepared combined plan'},computeKeys:['amount','service'],reviewKeys:['amount','service','epoch'],parents:['estimate'],guards:[guard]},
  {id:'appointment',effect:{to:domain,body:'Prepared appointment'},computeKeys:['time'],reviewKeys:['time','epoch'],guards:[guard,{op:'eq',key:'cancellations',value:[]}]},
  {id:'archive',effect:{to:domain,body:'Prepared archive'},computeKeys:[],reviewKeys:['epoch'],guards:[guard]},
 ],constraints:[{id:'combined-limit',actions:['estimate','service'],predicate:{op:'sum_lte',keys:['amount','service'],limitKey:'limit'}}]};
 const previous=approveWorkflow(prepareWorkflow(input),input.actions.map(a=>a.id),{reviewer:'synthetic-reviewer',now:1000});
 const current=structuredClone(previous);
 const mutate={
  irrelevant:()=>current.facts.note='new',amount:()=>current.facts.amount+=10,
  service:()=>current.facts.service+=10,appointment:()=>current.facts.time='10:00',
  revoked:()=>{current.facts.eligible=false;current.facts.epoch++;},
  reinstated:()=>current.facts.epoch+=2,
  budget:()=>current.facts.limit=1,
  new_cancellation:()=>current.facts.cancellations=['synthetic-row'],
  missing_evidence:()=>delete current.facts.cancellations,
  policy:()=>current.policyVersion='review-renewal/2',
  destination:()=>current.actions[0].effect.to='changed-recipient',
  expiry:()=>current.actions.forEach(a=>a.approval.expiresAt=999),
 };
 if(!mutate[mutation])throw Error('Unknown mutation');mutate[mutation]();
 // Independent, hand-specified reference for this finite fixture, not the
 // implementation under evaluation. These sets are deliberately reviewable.
 const all=input.actions.map(a=>a.id), expected={
  irrelevant:[[],[],[]],amount:[['estimate','combined'],['estimate','service','combined'],[]],
  service:[['service','combined'],['estimate','service','combined'],[]],
  appointment:[['appointment'],['appointment'],[]],revoked:[[],all,all],
  reinstated:[[],all,[]],budget:[[],['estimate','service'],['estimate','service','combined']],
  new_cancellation:[[],[],['appointment']],missing_evidence:[[],['appointment'],['appointment']],
  policy:[[],all,[]],destination:[['estimate','combined'],['estimate','service','combined'],[]],expiry:[[],all,[]],
 }[mutation];
 return {domain,mutation,seed,previous,current,expected:{regenerate:expected[0],review:expected[1],blocked:expected[2]}};
}
export const mutations=['irrelevant','amount','service','appointment','revoked','reinstated','budget','new_cancellation','missing_evidence','policy','destination','expiry'];
