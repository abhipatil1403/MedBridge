"use client";
import {useState} from "react";
import {useLanguage} from "@/context/language-context";
const cities:Record<string,number[]>={
 Delhi:[28.61,77.21], Mumbai:[19.08,72.88], Bengaluru:[12.97,77.59], Chennai:[13.08,80.27],
 Hyderabad:[17.39,78.49], Pune:[18.52,73.86], Kolkata:[22.57,88.36], Ahmedabad:[23.02,72.57],
 Jaipur:[26.91,75.79], Lucknow:[26.85,80.95], Kochi:[9.93,76.27], Chandigarh:[30.73,76.78],
};
export function CatalogueMap({rows}:{rows:{city:string|null;name:string;slug:string;point?:{lat:number;lon:number;evidence:string;reviewed_at:string}|null}[]}){
 const {t}=useLanguage();
 const names=[...new Set(rows.map(r=>r.city).filter((v):v is string=>!!v))].sort();
 const [branch,pick]=useState("");
 const [selected,set]=useState("");
 const city=names.includes(selected)?selected:names[0];
 if(!city)return null;
 const marker=rows.find(r=>r.slug===branch&&r.city===city)?.point;
 const position=marker?[marker.lat,marker.lon]:cities[city==="New Delhi"?"Delhi":city==="Bangalore"?"Bengaluru":city];
 const [lat,lon]=position||[];
 return <section className="grid gap-4 md:grid-cols-2">
 <div><select className="editorial-field" value={city} onChange={e=>{pick("");set(e.target.value)}} aria-label={t("City")}>{names.map(n=><option key={n}>{n}</option>)}</select>
 <div className="max-h-80 overflow-auto">{rows.filter(r=>r.city===city).map(r=><div className="border-b py-3" key={r.slug}><a className="font-medium" href={"/hospital/"+r.slug}>{r.name}</a><br/>{r.point&&<button type="button" className="partner-text-link me-3" onClick={()=>pick(r.slug)}>Show branch pin</button>}<a className="partner-text-link" target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/search?query="+encodeURIComponent(r.name+", "+city+", India")}>{t("Search on OpenStreetMap")} ↗</a></div>)}</div></div>
 <div>{position?<iframe className="w-full rounded-2xl h-80" referrerPolicy="no-referrer" title={city} src={"https://www.openstreetmap.org/export/embed.html?layer=mapnik&bbox="+(marker?[lon-.008,lat-.006,lon+.008,lat+.006].join(",")+"&marker="+lat+","+lon:[lon-.18,lat-.14,lon+.18,lat+.14].join(","))}/>:<a className="partner-text-link" rel="noreferrer" target="_blank" href={"https://www.openstreetmap.org/search?query="+encodeURIComponent(city+", India")}>{t("Search on OpenStreetMap")}</a>}
 <p className="text-sm text-slate-600">{marker?<a href={marker.evidence} rel="noreferrer" target="_blank">Branch source · {marker.reviewed_at.slice(0,10)}</a>:t("City overview only. Verify the hospital address before travelling.")} © OpenStreetMap contributors</p></div></section>
}
