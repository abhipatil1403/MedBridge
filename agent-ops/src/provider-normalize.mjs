export const cities = {
 Delhi:[28.61,77.21], Mumbai:[19.08,72.88], Bengaluru:[12.97,77.59], Chennai:[13.08,80.27],
 Hyderabad:[17.39,78.49], Pune:[18.52,73.86], Kolkata:[22.57,88.36], Ahmedabad:[23.02,72.57],
 Jaipur:[26.91,75.79], Lucknow:[26.85,80.95], Kochi:[9.93,76.27], Chandigarh:[30.73,76.78],
};
export function normalizeProviders(elements, city, fetchedAt) {
 const seen=new Set();
 return elements.flatMap(e=>{
  const t=e.tags || {}, name=t['name:en'] || t.name;
  if(!name || !['node','way','relation'].includes(e.type) || !Number.isSafeInteger(e.id))return [];
  const key=`osm:${e.type}:${e.id}`;if(seen.has(key))return [];seen.add(key);
  const kind=t.amenity==='hospital'||t.healthcare==='hospital'?'hospital':t.amenity==='doctors'||t.healthcare==='doctor'?'doctor_practice':'clinic';
  let website=null;try { const u=new URL(t.website || t['contact:website']);if(['http:','https:'].includes(u.protocol))website=u.href; }catch{}
  return [{external_id:key,name,kind,discovery_city:city,reported_city:t['addr:city'] || null,
    latitude:e.lat ?? e.center?.lat ?? null,longitude:e.lon ?? e.center?.lon ?? null,website,
    reported_specialties:t['healthcare:speciality']?.split(';') || [],
    source_url:`https://www.openstreetmap.org/${e.type}/${e.id}`,fetched_at:fetchedAt,
    attribution:'© OpenStreetMap contributors',license:'ODbL-1.0',review_status:'pending',
    doctor_registration:null,verified_diseases:[],ratings:null,
    limitations:'Map listing; existence, branch, services and practitioner identity require verification. A doctor practice is not a verified individual specialist.'}];
 });
}
