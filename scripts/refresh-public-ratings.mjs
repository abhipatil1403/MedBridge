/** Run manually: node scripts/refresh-public-ratings.mjs [--limit=10]
 * Reads catalogue CSV source pages only. No database mutation, login or API scraping.
 * Reuse permissions/terms must be checked by the operator before running.
 */
import {readFile,writeFile} from "node:fs/promises";
import {parse} from "csv-parse/sync";
const limit=Math.min(100,Math.max(1,Number(process.argv.find(x=>x.startsWith('--limit='))?.split('=')[1]||10)));
const output='src/data/provider-ratings.json';
const existing=JSON.parse(await readFile(output,'utf8'));
const inventory=(await Promise.all(['hospitals','doctors'].map(async type=>parse(await readFile(`data/${type}.csv`,'utf8'),{columns:true,skip_empty_lines:true}).map(r=>({name:r.hospital_name||r.doctor_name,city:r.city,url:r.source_url,type}))))).flat();
const clean=s=>String(s||'').toLowerCase().replace(/\b(dr|doctor|prof|hospital|hospitals)\b/g,'').replace(/[^a-z0-9]/g,'');
const allowed=new Set(['medigence.com','www.medigence.com']);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const policies=new Map();const findings=[];let fetched=0;let attempted=0;
async function page(url){const r=await fetch(url,{redirect:'error',headers:{'User-Agent':'MedBridgeCatalogueRatingReview/1.0'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`HTTP ${r.status}`);if(Number(r.headers.get('content-length'))>2000000)throw Error('Page too large');const reader=r.body.getReader();let size=0;const parts=[];try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000)throw Error('Page too large');parts.push(value);}}finally{await reader.cancel();}return Buffer.concat(parts).toString('utf8');}
async function policy(url){if(policies.has(url.origin))return policies.get(url.origin);const text=await page(url.origin+'/robots.txt');if(!/user-agent:/i.test(text))throw Error('robots policy unavailable');const blocked=[...text.matchAll(/^\s*disallow\s*:\s*([^#\r\n]*)/gim)].map(m=>m[1].trim()).filter(Boolean);const wait=Math.max(3000,...[...text.matchAll(/^\s*crawl-delay\s*:\s*([\d.]+)/gim)].map(m=>Number(m[1])*1000));const p={blocked,wait};policies.set(url.origin,p);return p;}
function nodes(value){if(!value||typeof value!=='object')return [];return [value,...Object.values(value).flatMap(v=>Array.isArray(v)?v.flatMap(nodes):nodes(v))];}
for(const item of inventory){if(attempted++>=limit)break;try{const url=new URL(item.url);if(url.protocol!=='https:'||!allowed.has(url.hostname)||!/^\/(hospital|doctor)\//.test(url.pathname))continue;const p=await policy(url);if(p.blocked.some(rule=>new RegExp('^'+rule.split('*').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*').replace(/\\\$$/,'$')).test(url.pathname)))throw Error('Skipped by conservative robots policy');await delay(p.wait);fetched++;const html=await page(url.href);let match=null;for(const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){let data;try{data=JSON.parse(script[1]);}catch{continue;}for(const n of nodes(data)){const types=[n['@type']].flat();if(!types.some(t=>['Hospital','Physician','MedicalClinic','MedicalBusiness'].includes(t)))continue;if(clean(n.name)!==clean(item.name))continue;const city=n.address?.addressLocality;if(!city||clean(city)!==clean(item.city))continue;const a=n.aggregateRating;if(!a)continue;const rating=Number(a.ratingValue),count=Number(a.reviewCount||a.ratingCount),best=Number(a.bestRating||5);if(!Number.isFinite(rating)||!Number.isSafeInteger(count)||count<1||best!==5||rating<1||rating>best)continue;match={rating,count,best,source:url.href,checkedAt:new Date().toISOString()};}}
if(match){existing[item.url]=match;findings.push({name:item.name,state:'recorded',...match});}else findings.push({name:item.name,state:'no matching public structured rating'});
}catch(error){findings.push({name:item.name,state:String(error.message)});}}
await writeFile(output,JSON.stringify(existing,null,2)+'\n');
await writeFile('public-ratings-review.json',JSON.stringify({checkedAt:new Date().toISOString(),fetched,findings},null,2)+'\n');
console.log(`Checked ${fetched} source pages. Saved sourced snapshots and public-ratings-review.json. No database records changed.`);
