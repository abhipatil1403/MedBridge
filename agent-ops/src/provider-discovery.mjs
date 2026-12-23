import { load } from 'cheerio';
import robotsParser from 'robots-parser';
import { value, iso } from './config.mjs';
import { hash, plainError, sourcePolicy } from './policy.mjs';
import { sourceRequest } from './network.mjs';
import { cities, normalizeProviders } from './provider-normalize.mjs';

export function discoverySources(area) {
 if(area!==undefined){
   const {city,lat,lon}=area||{};
   if(typeof city!=="string"||city.trim().length<2||city.length>80||
      !Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180)
     throw Error("Enter a city and valid decimal coordinates");
 }
 const locations=area?{[area.city.trim()]:[Number(area.lat.toFixed(4)),Number(area.lon.toFixed(4))]}:cities;
 return Object.entries(locations).map(([city,[lat,lon]])=>{
  // Bounded sample per city; public endpoint is not a complete registry.
  const query=`[out:json][timeout:12];(nwr(around:18000,${lat},${lon})[amenity~"^(hospital|clinic|doctors)$"];);out center tags 25;`;
  return {name:`Provider discovery · ${city}`,kind:'osm_providers',url:'https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),permission_url:'https://www.openstreetmap.org/copyright',permission_note:'OpenStreetMap ODbL discovery sample; retain attribution, branch verification and licence obligations. Not a complete registry.',interval_seconds:604800,requests_per_day:1,config:{city},terms_reviewed_at:iso()};
 });
}
export function parseOfficialProviders(body, source) {
 const $=load(body), result=[];
 const seen=new Set();
 function walk(x,depth=0) {
  if(depth>12||result.length>=25||!x||typeof x!=='object')return;
  if(Array.isArray(x)){for(const entry of x)walk(entry,depth+1);return;}
  for(const key of ['@graph','mainEntity','itemListElement','item','employee','member','department']){
    if(x[key])walk(x[key],depth+1);
  }
  if(result.length>=25)return;
  const types=[x['@type']].flat().map(t=>String(t).replace(/^https?:[/][/]schema[.]org[/]/,''));
  const specialties=[x.medicalSpecialty].flat().map(v=>typeof v==='string'?v:v?.name)
    .filter(v=>typeof v==='string'&&v.trim()).slice(0,12).map(v=>v.trim().slice(0,120));
  // schema.org Physician often describes a practice, not a person.
  const hospital=types.includes('Hospital'), doctor=types.includes('Person') && specialties.length>0;
  if(!hospital && !doctor)return;
  if(typeof x.name!=='string'||!x.name.trim())return;
  const identity=JSON.stringify([hospital,x.name.trim(),typeof x['@id']==='string'?x['@id']:'']);
  if(seen.has(identity))return;
  seen.add(identity);
  // Use a stable identifier for namesakes even when roster order changes.
  const suffix=typeof x['@id']==='string'?'|'+x['@id']:'';
  result.push({external_id:'official:'+hash(source.url+'|'+x.name+suffix),name:x.name.slice(0,200),kind:hospital?'hospital':'doctor',
   discovery_city:source.config.city,reported_city:x.address?.addressLocality || null,source_url:source.url,website:source.url,
   reported_specialties:specialties,review_status:'pending',
   attribution:'Official provider structured data',license:'Source-specific permission',fetched_at:iso(),doctor_registration:null,verified_diseases:[]});
 }
 $('script[type="application/ld+json"]').each((_,e)=>{try{walk(JSON.parse($(e).text()));}catch{}});
 return result.slice(0,25);
}
export async function collectProviders(ctx, source, {request=sourceRequest}={}) {
 if(source.enabled===false)return {skipped:true,reason:'disabled'};
 sourcePolicy(source,ctx.config.allowedHosts);
 const key='providers:'+source.id;
 let batch=ctx.checkpoint[key];
 if(batch && batch.fingerprint!==hash({url:source.url,config:source.config,terms:source.terms_reviewed_at}))throw plainError('SOURCE_CHANGED','Provider source changed; retry with a new research run');
 if(!batch){
  const claim=value(await ctx.db.rpc('mb_agent_source_claim',{p_id:source.id}));
  if(!claim)return {skipped:true};
  let error=null;
  try {
   if(source.kind==='official_providers') {
    const robots=await request(new URL('/robots.txt',source.url).href,ctx.config,{maxBytes:250000});
    if(robots.status!==200 || robotsParser(new URL('/robots.txt',source.url).href,robots.body).isAllowed(source.url,ctx.config.userAgent)!==true)throw plainError('ROBOTS_DENIED','Official provider source requires readable permitting robots policy');
    const delay=robotsParser(new URL('/robots.txt',source.url).href,robots.body).getCrawlDelay(ctx.config.userAgent)||0;
    if(delay>0)throw plainError('ROBOTS_DELAY','Use an official feed or a separately scheduled collector for sources requiring a crawl delay');
   }
   // Narrow only our standard city query after failure, preserving the approved endpoint and daily budget.
   const target=providerRequestUrl(source,claim.failures);
   const r=await request(target,{...ctx.config,signal:AbortSignal.any([AbortSignal.timeout(15000),...(ctx.config.signal?[ctx.config.signal]:[])])},{maxBytes:1000000});
   if(r.status!==200)throw plainError('PROVIDER_HTTP_'+r.status,'Provider source unavailable');
   let records;
   if(source.kind==='osm_providers'){
    const data=JSON.parse(r.body);if(data.remark || !Array.isArray(data.elements))throw plainError('PROVIDER_PARTIAL','Incomplete map response');
    records=normalizeProviders(data.elements,source.config.city,iso()).slice(0,25);
   }else records=parseOfficialProviders(r.body,source);
   batch={records,cursor:0,staged:0,fingerprint:hash({url:source.url,config:source.config,terms:source.terms_reviewed_at})};
   ctx.checkpoint[key]=batch;await ctx.saveCheckpoint();
  }catch(e){error=e.name==='AbortError' || e.name==='TimeoutError' || e.code==='ABORT_ERR' ? 'SOURCE_TIMEOUT' : e.code || 'PROVIDER_FETCH_FAILED';throw Object.assign(e,{code:error});}
  finally {
   // Failure backoff is separate from successful refresh cadence. The atomic
   // source-claim daily budget still prevents another request on the same day.
   const wait=error ? Math.min(86400,3600*2**Math.min(4,claim.failures||0)) : source.interval_seconds;
   value(await (ctx.config.controlDb || ctx.db).from('agent_ops_sources').update({last_fetched_at:iso(),next_fetch_at:new Date(Date.now()+wait*1000).toISOString(),last_error:error,failures:error?(claim.failures||0)+1:0,lease_token:null,lease_until:null}).eq('id',source.id).eq('lease_token',claim.lease_token));
  }
 }
 while(batch.cursor<batch.records.length){
  ctx.checkBudget();const r=batch.records[batch.cursor];
  value(await ctx.db.rpc('mb_agent_provider_stage',{p_source:source.id,p_job:ctx.job.id,p_external:r.external_id,p_record:r}));
  batch.cursor++;batch.staged++;await ctx.saveCheckpoint();
 }
 delete ctx.checkpoint[key];
 return {provider_candidates:batch.staged,sample_limit:25,city:source.config.city};
}

export function providerRequestUrl(source,failures){
   let target=source.url;
   if(source.kind==="osm_providers"&&failures>0){
    const u=new URL(target);
    const query=u.searchParams.get("data");
    if(u.origin==="https://overpass-api.de"&&u.pathname==="/api/interpreter"&&query?.includes("around:18000,")){
      let reduced=query.replace("around:18000,",failures>1?"around:3500,":"around:8000,");
      // Bound work after repeated upstream failures. Never issue an extra request.
      if(failures>=3){
        const coords=query.match(/around:18000,(-?[\d.]+),(-?[\d.]+)\)/);
        if(coords){
          const [,lat,lon]=coords;
          const expected=discoverySources({city:source.config.city,lat:Number(lat),lon:Number(lon)})[0];
          if(new URL(expected.url).searchParams.get("data")===query){
            const type=["hospital","clinic","doctors"][(failures-3)%3];
            reduced=`[out:json][timeout:7];nwr(around:3500,${lat},${lon})["amenity"="${type}"]["name"];out center tags 25;`;
          }
        }
      }
      u.searchParams.set("data",reduced);
      target=u.href;
    }
   }
   return target;
}
