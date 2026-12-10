import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewAssessment,assertReviewCurrent,reviewHealth} from '../src/review-adapter.mjs';
const config={reviewRenewal:true};
test('review adapter fails closed when the required migration is missing',async()=>{
 const db={rpc:async()=>({error:{code:'PGRST202'}})};
 await assert.rejects(()=>reviewAssessment(db,{id:'draft'},config),{code:'REVIEW_MIGRATION_REQUIRED'});
 assert.equal((await reviewHealth(db)).available,false);
});
test('assessment replaces stale in-memory revision and rejects an invalidated approval',async()=>{
 const action={id:'draft',status:'approved',revision:1};
 const db={rpc:async()=>({data:{action:{...action,status:'proposed',revision:2},basis:{material:{}},basis_hash:'a'.repeat(64),approval_current:false,regenerate:false,blocked:false,message:'Evidence changed'}})};
 await assert.rejects(()=>assertReviewCurrent(db,action,config),{code:'ACTION_STALE'});
 assert.equal(action.revision,2);assert.equal(action.status,'proposed');
});
test('incomplete assessment cannot approve or execute',async()=>{
 await assert.rejects(()=>reviewAssessment({rpc:async()=>({data:{}})},{id:'draft'},config),{code:'REVIEW_UNAVAILABLE'});
});
