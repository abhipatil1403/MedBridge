// Open-data discovery only. Never infers doctor credentials or disease coverage.
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { cities, normalizeProviders } from '../agent-ops/src/provider-normalize.mjs';
export { cities, normalizeProviders };
async function main(){
 const city=process.argv[2];if(!cities[city])throw Error('Choose one city: '+Object.keys(cities).join(', '));
 const [lat,lon]=cities[city];
 const query=`[out:json][timeout:35];(nwr(around:18000,${lat},${lon})[amenity~"^(hospital|clinic|doctors)$"];nwr(around:18000,${lat},${lon})[healthcare~"^(hospital|clinic|doctor)$"];);out center tags;`;
 const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'MedBridgeAcademicDiscovery/1.0'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw Error(`Overpass HTTP ${response.status}; stop and retry later, no endpoint rotation.`);
 const text=await response.text();if(text.length>8000000)throw Error('Response exceeds local discovery cap');
 const data=JSON.parse(text);if(data.remark || !Array.isArray(data.elements))throw Error('Incomplete Overpass response; no data accepted');
 const fetchedAt=new Date().toISOString(), records=normalizeProviders(data.elements,city,fetchedAt);
 await mkdir('data/provider-discovery',{recursive:true});
 const report={city,radius_km:18,fetched_at:fetchedAt,records:records.length,
   hospitals:records.filter(r=>r.kind==='hospital').length,doctor_practices:records.filter(r=>r.kind==='doctor_practice').length,
   verified_individual_doctors:0,verified_diseases:0,complete_city_coverage:false,
   attribution:'© OpenStreetMap contributors',license:'https://opendatacommons.org/licenses/odbl/1-0/'};
 await writeFile(`data/provider-discovery/${city}.json`,JSON.stringify({report,records},null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
