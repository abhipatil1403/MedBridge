"use client";
import {useState} from "react";
import {useLanguage} from "@/context/language-context";
const cities:Record<string,number[]>={
 Delhi:[28.61,77.21], Mumbai:[19.08,72.88], Bengaluru:[12.97,77.59], Chennai:[13.08,80.27],
 Hyderabad:[17.39,78.49], Pune:[18.52,73.86], Kolkata:[22.57,88.36], Ahmedabad:[23.02,72.57],
 Jaipur:[26.91,75.79], Lucknow:[26.85,80.95], Kochi:[9.93,76.27], Chandigarh:[30.73,76.78],
};
export function CatalogueMap({rows}:{rows:{city:string|null;name:string;slug:string}[]}){
 const {t}=useLanguage();
 const names=[...new Set(rows.map(r=>r.city).filter((v):v is string=>!!v))].sort();
 const [selected,set]=useState("");
 const city=names.includes(selected)?selected:names[0];
 if(!city)return null;
 const position=cities[city==="New Delhi"?"Delhi":city==="Bangalore"?"Bengaluru":city];
 const [lat,lon]=position||[];
 return <section className="grid gap-4 md:grid-cols-2">
 <div><select className="editorial-field" value={city} onChange={e=>set(e.target.value)} aria-label={t("City")}>{names.map(n=><option key={n}>{n}</option>)}</select>
 <div className="max-h-80 overflow-auto">{rows.filter(r=>r.city===city).map(r=><div className="border-b py-3" key={r.slug}><a className="font-medium" href={"/hospital/"+r.slug}>{r.name}</a><br/><a className="partner-text-link" target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/search?query="+encodeURIComponent(r.name+", "+city+", India")}>{t("Search on OpenStreetMap")} ↗</a></div>)}</div></div>
 <div>{position?<iframe className="w-full rounded-2xl h-80" referrerPolicy="no-referrer" title={city} src={"https://www.openstreetmap.org/export/embed.html?layer=mapnik&bbox="+[lon-.18,lat-.14,lon+.18,lat+.14].join(",")}/>:<a className="partner-text-link" rel="noreferrer" target="_blank" href={"https://www.openstreetmap.org/search?query="+encodeURIComponent(city+", India")}>{t("Search on OpenStreetMap")}</a>}
 <p className="text-sm text-slate-600">{t("City overview only. Verify the hospital address before travelling.")} © OpenStreetMap contributors</p></div></section>
}
