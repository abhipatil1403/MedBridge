import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outreach,content} from '../src/agents.mjs';
function context(rows,rebuild){
 const proposed=[],queries=[];
 const db={rpc:async()=>({data:true}),from(table){
  const filters=[];queries.push({table,filters});
  let patch=null;
  return {select(){return this;},eq(k,v){filters.push([k,v]);return this;},is(k,v){filters.push([k,v]);return this;},in(k,v){filters.push([k,v]);return this;},order(){return this;},limit(){return this;},update(value){patch=value;return this;},
   then(resolve,reject){try{const data=(rows[table]||[]).filter(row=>filters.every(([k,v])=>Array.isArray(v)?v.includes(row[k]):row[k]===v));if(patch)for(const row of data)Object.assign(row,patch);return Promise.resolve({data,error:null}).then(resolve,reject);}catch(e){return Promise.reject(e).then(resolve,reject);}}
  };
 }};
 return {db,job:{checkpoint:{rebuild}},config:{model:'synthetic-test-model'},settings:{model_tokens_per_day:100000},step:async(_,fn)=>fn(),exists:async()=>false,propose:async a=>proposed.push(a),finding:async()=>{},proposed,queries};
}
test('replacement jobs target one contact or brief and generate a new unapproved proposal',async()=>{
 const originalFetch=globalThis.fetch,oldKey=process.env.GROQ_API_KEY;
 process.env.GROQ_API_KEY='synthetic-key-not-sent';
 let calls=0;
 globalThis.fetch=async()=>{calls++;return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({subject:'Test introduction',body:'Administrative information for human review. '.repeat(10),title:'Test article',summary:'Synthetic summary',evidence_ids:['evidence']})}}]})};};
 try{
  const campaigns=[{id:'campaign',status:'active',audience_kind:'ngo',name:'Test',goal:'Test',priority:50},{id:'other',status:'active',audience_kind:'ngo'}];
  const contacts=[{id:'selected',name:'One',organization:'Synthetic',kind:'ngo',country:'India',language:'English',outreach_allowed:true,suppressed_at:null},{id:'other',name:'Two',kind:'ngo',outreach_allowed:true,suppressed_at:null}];
  const ctx=context({agent_ops_campaigns:campaigns,agent_ops_contacts:contacts},{action_id:'old',revision:2,campaign_id:'campaign',contact_id:'selected'});
  await outreach(ctx);
  assert.equal(ctx.proposed.length,1);assert.equal(ctx.proposed[0].payload.contact_id,'selected');
  assert.match(ctx.proposed[0].key,/:replacement:old:2$/);assert.equal(ctx.proposed[0].status,undefined);
  const article=context({agent_ops_briefs:[{id:'brief',title:'Synthetic',status:'queued',evidence_ids:['evidence']},{id:'other',title:'Other',status:'queued',evidence_ids:['evidence']}],agent_ops_evidence:[{id:'evidence',source_id:'source',title:'Evidence',url:'https://example.invalid/e',excerpt:'Synthetic',content_hash:'hash',review_status:'accepted'}]},
   {action_id:'old-article',revision:4,brief_id:'brief'});
  await content(article);
  assert.equal(article.proposed.length,1);assert.equal(article.proposed[0].payload.brief_id,'brief');
  assert.match(article.proposed[0].key,/:replacement:old-article:4$/);assert.equal(calls,2);
 }finally{globalThis.fetch=originalFetch;if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey;}
});
test('ineligible replacement jobs fail visibly for retry instead of silently completing without a draft',async()=>{
 const email=context({agent_ops_campaigns:[]},{action_id:'old',revision:2,campaign_id:'campaign',contact_id:'selected'});
 await assert.rejects(()=>outreach(email),{code:'REPLACEMENT_BLOCKED'});
 const article=context({agent_ops_briefs:[{id:'brief',status:'queued',title:'Test',evidence_ids:['missing']}],agent_ops_evidence:[]},{action_id:'old',revision:2,brief_id:'brief'});
 await assert.rejects(()=>content(article),{code:'REPLACEMENT_BLOCKED'});
 assert.equal(email.proposed.length+article.proposed.length,0);
});
