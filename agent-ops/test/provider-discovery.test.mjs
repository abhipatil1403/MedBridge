import {test} from 'node:test';
import assert from 'node:assert/strict';
import {discoverySources,parseOfficialProviders,collectProviders} from '../src/provider-discovery.mjs';
import {sourcePolicy} from '../src/policy.mjs';
test('city sources are bounded, allowlisted and explicit samples',()=>{
 const sources=discoverySources();assert.equal(sources.length,12);
 for(const s of sources){assert.equal(sourcePolicy(s,['overpass-api.de']).kind,'osm_providers');assert.match(new URL(s.url).searchParams.get('data'),/out center tags 25/);assert.equal(s.requests_per_day,1);}
});
test('official structured data distinguishes persons, hospitals and practices without inferring credentials',()=>{
 const rows=parseOfficialProviders('<script type="application/ld+json">'+JSON.stringify({'@graph':[
  {'@type':'Hospital',name:'Hospital'}, {'@type':'Physician',name:'Practice'}, {'@type':'Person',name:'Doctor',medicalSpecialty:'Cardiology'}
 ]})+'</script>',{url:'https://official.example/doctors',config:{city:'Pune'}});
 assert.deepEqual(rows.map(r=>r.kind),['hospital','doctor']);assert.equal(rows[1].doctor_registration,null);
});
test('map candidates survive a yield and resume without a second network fetch',async()=>{
 const s={...discoverySources()[0],id:'s',failures:0,lease_token:'lease'};let requests=0,staged=0,saved;
 const db={async rpc(name,args){if(name==='mb_agent_source_claim')return {data:s};if(name==='mb_agent_provider_stage')staged++;return {data:'candidate'};},from(){const q={update(){return q;},eq(){return q;},then(fn){return Promise.resolve({data:null}).then(fn);}};return q;}};
 const ctx={db,config:{freeMode:true,allowedHosts:['overpass-api.de']},checkpoint:{},job:{id:'job'},async saveCheckpoint(){saved=structuredClone(this.checkpoint);},checkBudget(){if(staged===1)throw Object.assign(Error('yield'),{code:'SERVERLESS_YIELD'});}};
 const request=async()=>{requests++;return {status:200,body:JSON.stringify({elements:[1,2].map(id=>({type:'node',id,tags:{name:'Hospital '+id,amenity:'hospital'}}))})};};
 await assert.rejects(()=>collectProviders(ctx,s,{request}),{code:'SERVERLESS_YIELD'});
 assert.equal(saved['providers:s'].cursor,1);ctx.checkpoint=saved;ctx.checkBudget=()=>{};
 const result=await collectProviders(ctx,s,{request});assert.equal(result.provider_candidates,2);assert.equal(requests,1);assert.equal(staged,2);
});

test("a custom map area uses one bounded source and rejects invalid coordinates",()=>{
 const [s]=discoverySources({city:"Pune central",lat:18.52,lon:73.86});
 assert.equal(sourcePolicy(s,["overpass-api.de"]).config.city,"Pune central");
 assert.equal(s.url,discoverySources().find(x=>x.config.city==="Pune").url);
 for(const lat of [null,"18",NaN,91])assert.throws(()=>discoverySources({city:"Pune",lat,lon:73}));
});

test('nested official rosters preserve explicit specialties, suppress duplicate IDs and ignore ambiguous people',()=>{
 const doctor={'@type':'https://schema.org/Person','@id':'#d1',name:'Example',medicalSpecialty:[{name:'Cardiology'},'Surgery']};
 const value={mainEntity:{itemListElement:[{item:doctor},{item:doctor},{item:{...doctor,'@id':'#d2'}},{item:{...doctor,medicalSpecialty:[]}}]}};
 const rows=parseOfficialProviders('<script type="application/ld+json">'+JSON.stringify(value)+'</script>',{url:'https://official.example/team',config:{city:'Pune'}});
 assert.equal(rows.length,2);
 assert.notEqual(rows[0].external_id,rows[1].external_id);
 value.mainEntity.itemListElement.reverse();
 const reordered=parseOfficialProviders('<script type="application/ld+json">'+JSON.stringify(value)+'</script>',{url:'https://official.example/team',config:{city:'Pune'}});
 assert.equal(reordered[0].external_id,rows[1].external_id);
 assert.deepEqual(rows[0].reported_specialties,['Cardiology','Surgery']);
 assert.ok(rows.every(r=>r.review_status==='pending'&&r.doctor_registration===null));
});

test("failure fallback narrows only approved standard map requests", async()=>{
 const {providerRequestUrl}=await import("../src/provider-discovery.mjs");
 const s=discoverySources()[0];
 assert.equal(providerRequestUrl(s,0),s.url);
 assert.match(new URL(providerRequestUrl(s,2)).searchParams.get("data"),/around:3500,/);
 assert.equal(providerRequestUrl({...s,kind:"official_providers"},3),s.url);
 for(const [i,type] of ["hospital","clinic","doctors"].entries()){
   const next=new URL(providerRequestUrl(s,i+3));
   assert.equal(next.origin,new URL(s.url).origin);
   assert.ok(next.searchParams.get("data").includes('["amenity"="'+type+'"]["name"]'));
   assert.ok(next.searchParams.get("data").endsWith("out center tags 25;"));
 }
});
