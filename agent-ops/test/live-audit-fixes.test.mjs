import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectProviders,discoverySources} from '../src/provider-discovery.mjs';
import {enquiries} from '../src/agents.mjs';
test('provider failures use a bounded backoff rather than the weekly success cadence',async()=>{
 const source={...discoverySources()[0],id:'source',failures:0,lease_token:'lease'};let update;
 const db={rpc:async()=>({data:source}),from(){const q={update(p){update=p;return q;},eq(){return q;},then(fn){return Promise.resolve({data:null}).then(fn);}};return q;}};
 const before=Date.now();
 await assert.rejects(()=>collectProviders({db,config:{allowedHosts:['overpass-api.de']},checkpoint:{}},source,{request:async()=>({status:502})}),{code:'PROVIDER_HTTP_502'});
 assert.ok(Date.parse(update.next_fetch_at)-before>=3600000);
 assert.ok(Date.parse(update.next_fetch_at)-before<3700000);
 assert.equal(source.requests_per_day,1);
});
test('care queue resumes past completed cases without querying their conversation again',async()=>{
 const saved={'care-case:first':{waiting:1}};const queried=[];
 const db={from(table){let id;const q=new Proxy({}, {get(_t,k){if(k==='then')return fn=>Promise.resolve({data:table==='cases'?[{id:'first',patient_id:'p'},{id:'second',patient_id:'p'}]:table==='user_profiles'?[{id:'p',is_active:true}]:[]}).then(fn);return (...args)=>{if(k==='eq' && args[0]==='case_id'){id=args[1];queried.push(id);}return q;};}});return q;}};
 const result=await enquiries({db,config:{},async step(key,fn){if(key in saved)return saved[key];const value=await fn();saved[key]=value;return value;},finding:async()=>{},exists:async()=>true});
 assert.deepEqual(queried,['second']);assert.equal(result.patient_waiting,1);
 assert.deepEqual(saved['care-case:second'],{waiting:0});
});
