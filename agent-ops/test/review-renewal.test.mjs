import { test } from "node:test";
import assert from "node:assert/strict";
import { canonical,digest,prepareWorkflow,approveWorkflow,reviewRenewal,rebuildAction,consumeAction,evaluatePredicate } from "../src/review-renewal.mjs";
const now=1000;
function fixture({linked=false}={}) {
 const w=prepareWorkflow({facts:{quote:100,stay:20,time:"09:00",consent:true,authority_epoch:1,cancellations:[],photo:"old"},
  actions:[
   {id:"estimate",effect:{recipient:"patient",body:"Estimate 100"},computeKeys:["quote"],reviewKeys:["quote","authority_epoch"],guards:[{op:"eq",key:"consent",value:true},{op:"eq",key:"cancellations",value:[]}]},
   {id:"combined",effect:{recipient:"patient",body:"Combined 120"},computeKeys:["quote","stay"],reviewKeys:["quote","stay","authority_epoch"],parents:["estimate"],guards:[{op:"eq",key:"consent",value:true}]},
   {id:"reminder",effect:{recipient:"patient",body:"Appointment 09:00"},computeKeys:["time"],reviewKeys:["time","authority_epoch"],guards:[{op:"eq",key:"consent",value:true}]},
  ],constraints:linked?[{id:"joint-budget",actions:["estimate","combined"],predicate:{op:"sum_lte",keys:["quote","stay"],limit:500}}]:[]});
 return approveWorkflow(w,w.actions.map(a=>a.id),{reviewer:"human",now});
}
test("canonical hashes do not depend on object order and reject non-JSON evidence",()=>{
 assert.equal(digest({a:1,b:2}),digest({b:2,a:1}));
 assert.throws(()=>canonical({a:undefined}));assert.throws(()=>digest(NaN));
 assert.throws(()=>canonical(Array(2)));assert.throws(()=>reviewRenewal(fixture(),{now:NaN}),/finite current time/);
});
test("irrelevant changes preserve all existing approvals",()=>{
 const w=fixture();w.facts.photo="new";
 assert(reviewRenewal(w,{now}).every(r=>r.state==="preserved"));
});
test("quote changes rebuild dependent outputs while retaining an independent appointment review",()=>{
 const w=fixture();w.facts.quote=110;
 const result=reviewRenewal(w,{now});
 assert.equal(result.find(r=>r.id==="estimate").regenerate,true);
 assert.equal(result.find(r=>r.id==="combined").regenerate,true);
 assert.equal(result.find(r=>r.id==="reminder").state,"preserved");
 assert.throws(()=>consumeAction(w,"estimate",{now}),/Execution denied/);
});
test("cross-action evidence changes renew a linked review even when its own computation is unchanged",()=>{
 let w=fixture({linked:true});
 w.actions.find(a=>a.id==="estimate").reviewKeys=["quote","authority_epoch"];
 // stay is read by the other member and the shared constraint, not this computation.
 w.facts.stay=30;
 const r=reviewRenewal(w,{now}).find(r=>r.id==="estimate");
 assert.equal(r.regenerate,false);assert.equal(r.reviewRequired,true);
});
test("shared aggregate conditions block every member, not only individually expensive actions",()=>{
 const w=fixture({linked:true});w.facts.quote=450;w.facts.stay=100;
 const r=reviewRenewal(w,{now});
 assert(r.filter(x=>["estimate","combined"].includes(x.id)).every(x=>x.blocked));
 assert.equal(r.find(x=>x.id==="reminder").state,"preserved");
});
test("missing and newly inserted negative-query evidence fail closed",()=>{
 const w=fixture();delete w.facts.cancellations;
 assert.equal(reviewRenewal(w,{now})[0].blocked,true);
 assert.throws(()=>evaluatePredicate({op:"not",arg:{op:"exists",key:"untracked"}},{}),/Missing evidence/);
 const w2=fixture();w2.facts.cancellations=["new cancellation"];
 assert.equal(reviewRenewal(w2,{now})[0].blocked,true);
});
test("withdrawn permission blocks execution and its generation prevents approval revival",()=>{
 const w=fixture();w.facts.consent=false;w.facts.authority_epoch++;
 assert(reviewRenewal(w,{now}).every(r=>r.blocked));
 w.facts.consent=true;w.facts.authority_epoch++;
 assert(reviewRenewal(w,{now}).every(r=>r.reviewRequired));
});
test("rebuilding content never transfers approval; reapproval is explicit and consumption prevents replay",()=>{
 let w=fixture();w.facts.quote=110;
 w=rebuildAction(w,"estimate",{recipient:"patient",body:"Estimate 110"});
 assert.equal(w.actions[0].approval,null);
 w=rebuildAction(w,"combined",{recipient:"patient",body:"Combined 130"});
 w=approveWorkflow(w,["estimate","combined"],{reviewer:"human",now});
 const used=consumeAction(w,"estimate",{now});
 assert.throws(()=>consumeAction(used,"estimate",{now}),/Execution denied/);
 assert.equal(reviewRenewal(w,{now:3601001})[0].reviewRequired,true);
});
test("changed destinations, policies and computation cycles cannot reuse approval",()=>{
 const w=fixture();w.actions[0].effect.recipient="someone else";
 assert.equal(reviewRenewal(w,{now})[0].regenerate,true);
 const p=fixture();p.policyVersion="changed";assert(reviewRenewal(p,{now}).every(r=>r.reviewRequired));
 const cycle=fixture();cycle.actions[0].parents=["combined"];assert.throws(()=>reviewRenewal(cycle,{now}),/cycle/);
});
test("small exhaustive change census preserves only reviews whose declared material facts and effects remain applicable",()=>{
 let checked=0;
 for(const q of [100,110])for(const stay of [20,30])for(const time of ["09:00","10:00"])for(const consent of [true,false])for(const photo of ["old","new"]){
  const w=fixture();Object.assign(w.facts,{quote:q,stay,time,consent,photo});
  const result=reviewRenewal(w,{now});
  // Independent expectations from this finite fixture's task definitions.
  for(const r of result){
   if(!consent)assert(r.blocked);
   else if(r.id==="estimate")assert.equal(r.state==="preserved",q===100);
   else if(r.id==="combined")assert.equal(r.state==="preserved",q===100&&stay===20);
   else assert.equal(r.state==="preserved",time==="09:00");
  }checked++;
 }
 assert.equal(checked,32);
});
