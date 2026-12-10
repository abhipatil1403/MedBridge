import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mutate} from '../src/api.mjs';
const id='123e4567-e89b-42d3-a456-426614174000',peer='123e4567-e89b-42d3-a456-426614174001';
const actor={id:'123e4567-e89b-42d3-a456-426614174002'};
test('approval forwards the displayed token to the atomic decision RPC',async()=>{
 const token='a'.repeat(64),calls=[];
 const row={id,status:'proposed',revision:3,kind:'portal_notification',quality:{pass:true},payload:{context:'ledger_due',user_id:peer,link:'https://portal.example/account',body:'Synthetic administrative message for human review.'}};
 const db={from(table){return {select(){return this;},eq(){return this;},maybeSingle:async()=>({data:table==='agent_ops_actions'?structuredClone(row):{id:peer,is_active:true,timezone:null}})};},rpc:async(name,args)=>{
  calls.push({name,args});return name==='mb_agent_review_assess'?{data:{action:row,basis:{material:{}},basis_hash:token,can_approve:true,approval_current:false,blocked:false,regenerate:false}}:{data:{id}};
 }};
 await mutate(db,{reviewRenewal:true,portalUrl:'https://portal.example'},actor,'/api/actions',{id,revision:3,action:'approve',review_basis_hash:token});
 const decision=calls.find(c=>c.name==='mb_agent_review_decide');
 assert.equal(decision.args.p_expected_basis,token);assert.equal(decision.args.p_expected_revision,3);
 await assert.rejects(()=>mutate(db,{reviewRenewal:true,portalUrl:'https://portal.example'},actor,'/api/actions',{id,revision:3,action:'approve'}));
});
test('shared conditions can reference only selected actions and unsupported predicates never reach SQL',async()=>{
 const calls=[],db={rpc:async(name,args)=>{calls.push({name,args});return {data:{saved:true}};}};
 const base={id,revision:1,related_ids:[peer],reason:'These estimates share a decision'};
 await mutate(db,{reviewRenewal:true},actor,'/api/review-links',{...base,predicate:{op:'sum_lte',keys:['quote_total:'+id,'quote_total:'+peer],limit:200}});
 assert.equal(calls[0].name,'mb_agent_review_link');
 await assert.rejects(()=>mutate(db,{},actor,'/api/review-links',{...base,predicate:{op:'exists',key:'unrelated'}}),/selected actions/);
 await assert.rejects(()=>mutate(db,{},actor,'/api/review-links',{...base,predicate:{op:'execute_sql'}}),/Unsupported predicate/);
 assert.equal(calls.length,1);
});
