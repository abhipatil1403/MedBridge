"use client";
import {useState} from "react";
import Link from "@/components/workspace-link";
import {useLanguage} from "@/context/language-context";
import {addDaysKey,dateKeyInZone,monthGridFromKey,parseDateKey,weekDaysFromKey} from "@/lib/calendar-grid";
import {ChevronLeft,ChevronRight} from "@/components/ui-icons";

export type CareDate={id:string;at:string|null;title:string;status?:string;href?:string;end?:string};
const zone="Asia/Kolkata";
const dayOf=(at:string)=>at.length===10?at:dateKeyInZone(at,zone);

export function CareCalendar({entries,title}:{entries:CareDate[];title:string}){
 const {language,t}=useLanguage();
 const today=dateKeyInZone(new Date(),zone);
 const dated=entries.filter(x=>x.at&&Number.isFinite(Date.parse(x.at))).sort((a,b)=>Date.parse(a.at!)-Date.parse(b.at!));
 const [key,setKey]=useState(()=>dayOf(dated.find(x=>dayOf(x.at!)>=today)?.at||dated.at(-1)?.at||today));
 const [mode,setMode]=useState("Week");
 const cells=mode==="Month"?monthGridFromKey(key):weekDaysFromKey(key).map(k=>({key:k,day:Number(k.slice(-2)),inMonth:true}));
 const fmt=(k:string,opts:Intl.DateTimeFormatOptions)=>parseDateKey(k).toLocaleDateString(language,{...opts,timeZone:"UTC"});
 function step(direction:number){
   if(mode==="Week")return setKey(addDaysKey(key,direction*7));
   const d=parseDateKey(key);
   d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+direction);
   setKey(d.toISOString().slice(0,10));
 }
 const visible=mode==="List"?dated:dated.filter(x=>dayOf(x.at!)===key);
 const time=(at:string)=>at.length===10?"":new Date(at).toLocaleTimeString(language,{hour:"2-digit",minute:"2-digit",timeZone:zone});
 return <section className="care-dates" aria-label={title}>
   <div className="flex flex-wrap items-center justify-between gap-3">
     <h3 className="text-lg font-medium text-[#0B1F3A]">{title}</h3>
     <div className="flex gap-1 rounded-full border border-slate-200 p-1 print:hidden">
       {["Week","Month","List"].map(v=><button type="button" key={v} className="mb-filter rounded-full" aria-pressed={v===mode} onClick={()=>setMode(v)}>{t(v)}</button>)}
     </div>
   </div>
   {mode!=="List"&&<div className="print:hidden">
    <div className="my-3 flex flex-wrap items-center gap-2">
     {[-1,1].map(dir=>{const Icon=dir<0?ChevronLeft:ChevronRight;return <button type="button" key={dir} aria-label={t(dir<0?"Previous":"Next")} className="grid size-9 place-items-center rounded-full border border-slate-200" onClick={()=>step(dir)}><Icon size={16} className="rtl:rotate-180"/></button>})}
     <strong className="font-medium">{fmt(key,{month:"long",year:"numeric"})}</strong>
     <button type="button" className="ms-auto text-[#0B5C4C]" onClick={()=>setKey(today)}>{t("Today")}</button>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center">
      {cells.slice(0,7).map(c=><span key={c.key} className="truncate text-xs">{fmt(c.key,{weekday:"short"})}</span>)}
      {cells.map(c=>{
        const n=dated.filter(x=>dayOf(x.at!)===c.key).length;
        return <button key={c.key} type="button" aria-pressed={c.key===key} aria-label={fmt(c.key,{dateStyle:"full"})+" · "+n} onClick={()=>setKey(c.key)}
          className={`day-cell ${n?"bg-[#e6f4ee]":"bg-[#FAFAF9]"} ${c.key===today?"ring-1 ring-inset ring-[#0B5C4C]":""}`}>
          {c.day}<small>{n||""}</small>
        </button>
      })}
    </div>
   </div>}
   <div aria-live="polite" className="mt-3 print:hidden">{!visible.length&&<p>{mode==="List"?title:fmt(key,{dateStyle:"medium"})} · 0</p>}</div>
   {dated.map(x=><div key={x.id} className={`${visible.includes(x)?"flex":"hidden"} print:flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 py-3`}>
    <time dateTime={x.at!} className="text-xs tabular-nums">{fmt(dayOf(x.at!),{dateStyle:"medium"})} {time(x.at!)}{x.end&&" – "+(dayOf(x.end)!==dayOf(x.at!)?fmt(dayOf(x.end),{dateStyle:"medium"})+" ":"")+time(x.end)} {time(x.at!)&&"IST"}</time>
    {x.href?<Link className="font-medium text-[#0B5C4C] underline underline-offset-4" href={x.href}>{x.title}</Link>:<strong className="font-medium text-[#0B1F3A]">{x.title}</strong>}
    {x.status&&<span className="ms-auto text-xs">{t(x.status.replaceAll("_"," "))}</span>}
   </div>)}
 </section>;
}
