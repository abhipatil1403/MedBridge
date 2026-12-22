"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import {useState} from "react";
import {compareOffers,csvCell,forecast,type Offer,type Preferences} from "@/lib/journey-planning";
import {TaskForm} from "./task-form";
import {useLanguage} from "@/context/language-context";
type Route={hospital_id:string;source:string;receiver:string;kind:string;label:string};
export function JourneyTools({offers,totals,routes,initialBudget,today}:{
 offers:Offer[];totals:Record<string,number[]>;routes:Route[];initialBudget:number;today:string;
}){
  const {t:uiLabel}=useInterfaceLanguage();
 const {t,language}=useLanguage();
 const [prefs,set]=useState<Preferences>({city:"",budget:initialBudget,days:0,priority:"cost",strict:false,requiredTerms:[]});
 const [reserve,setReserve]=useState(10);
 const commonTerms=["icu","physiotherapy","implant","accommodation","follow-up consultation"];
 const toggleTerm=(term:string)=>set(prev=>{
  const list=prev.requiredTerms||[];
  return {...prev,requiredTerms:list.includes(term)?list.filter(x=>x!==term):[...list,term]};
 });
 const rows=compareOffers(offers,prefs,today);
 const money=(n:number)=>new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100);
 function download(){
   const entries=[
    ["Hospital","City","USD","Days","Validity","Evidence completeness","Includes","Excludes","Clarify"],
    ...rows.map(({o,questions,completeness})=>[o.hospital?.name,o.hospital?.city,o.total_amount_usd,o.estimated_stay_days,o.valid_until,`${completeness.percent}%`,o.inclusions?.join(", "),o.exclusions?.join(", "),questions.join(", ")]),
    [],["Currency","Planned","Spent","With reserve","Remaining"],
    ...Object.entries(totals).map(([c,[p,s]])=>{const f=forecast(p,s,reserve);return [c,p/100,s/100,f.ceiling/100,f.remaining/100];})
   ];
   const url=URL.createObjectURL(new Blob(["\uFEFF"+entries.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
   const a=document.createElement("a");a.href=url;a.download="journey-comparison.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
  <h3 className="text-xl font-medium text-[#0B1F3A]">{t("Compare options")}</h3>
  {!!offers.length&&<>
    <div className="grid gap-3 md:grid-cols-4">
     <label>{t("City")}<input className="editorial-field" value={prefs.city} onChange={e=>set({...prefs,city:e.target.value})}/></label>
     {(["budget","days"] as const).map(k=><label key={k}>{k==="budget"?uiLabel("Budget (USD)"):uiLabel("Maximum days")}<input className="editorial-field" type="number" min="0" placeholder={uiLabel("Any")} value={prefs[k]||""} onChange={e=>set({...prefs,[k]:Math.max(0,Number(e.target.value))})}/></label>)}
     <label><UiCopy value="Prioritise"/><select className="editorial-field" value={prefs.priority} onChange={e=>set({...prefs,priority:e.target.value as Preferences["priority"]})}><option value="cost">Budget</option><option value="city">City</option><option value="stay">Stay</option></select></label>
    </div>
    <fieldset className="flex flex-wrap gap-2 text-xs">
      <legend className="mb-1 text-[#475569]"><UiCopy value="Must include (optional)"/></legend>
      {commonTerms.map(term=>{
        const active=(prefs.requiredTerms||[]).includes(term);
        return <button type="button" key={term} onClick={()=>toggleTerm(term)}
          className={`rounded-full border px-3 py-1 capitalize ${active?"border-[#0B5C4C] bg-[#eff7f3] text-[#0B5C4C] font-medium":"border-slate-200 bg-white text-[#475569]"}`}>
          {term}
        </button>;
      })}
    </fieldset>
    <p className="text-xs text-[#475569]"><UiCopy value="Quotes within their stated dates appear first. Each matched requirement counts once (your priority counts twice), with evidence completeness breaking ties. Confirm price and availability with the hospital."/></p>
    <label><input type="checkbox" checked={prefs.strict} onChange={e=>set({...prefs,strict:e.target.checked})}/> <UiCopy value="Show only exact matches with current validity and recent records"/></label>
    {!rows.length&&<button className="underline text-[#0B5C4C]" onClick={()=>set({...prefs,strict:false,requiredTerms:[]})}><UiCopy value="No exact match. Relax filters and show alternatives"/></button>}
    {rows.map(({o,reasons,issues,questions,completeness})=><div key={o.id} className="border-t pt-3 space-y-2">
     <div className="flex flex-wrap items-center justify-between gap-2">
       <strong className="text-[#0B1F3A]">{o.hospital?.name} · USD {o.total_amount_usd??"—"}</strong>
       <span className="inline-flex rounded-full border border-slate-200 bg-[#FAFAF9] px-2.5 py-0.5 text-xs text-[#475569]"><UiCopy value="Evidence"/> {completeness.percent}%</span>
     </div>
     {!!reasons.length&&<p className="text-[#0B5C4C]"><UiCopy value="Matched ·"/> {reasons.join(" · ")}</p>}
     {!!issues.length&&<p className="text-[#475569]"><UiCopy value="Needs review ·"/> {issues.join(" · ")}</p>}
     {!!completeness.missing.length&&<p className="text-xs text-[#475569]"><UiCopy value="Missing quote fields ·"/> {completeness.missing.join(", ")}</p>}
     {!!questions.length&&<p className="text-xs text-[#475569]"><UiCopy value="Excluded, conflicting or unspecified ·"/> {questions.join(", ")}</p>}
     {routes.filter(r=>r.hospital_id===o.hospital_id).map(r=><details key={r.receiver}>
       <summary className="cursor-pointer text-[#0B5C4C]"><UiCopy value="Ask this hospital for clarification"/></summary>
       <TaskForm action="create" route={r} initial={("Please clarify the final cost and validity for quote "+o.id+" and any additional charges. "+questions.join(", ")).slice(0,1200)}/>
     </details>)}
    </div>)}
  </>}
  {!!Object.keys(totals).length&&<>
    <label><UiCopy value="Reserve percentage"/><input className="editorial-field" type="number" min="0" max="100" value={reserve} onChange={e=>setReserve(Math.min(100,Math.max(0,Number(e.target.value))))}/></label>
    {Object.entries(totals).map(([currency,[p,s]])=>{
      const f=forecast(p,s,reserve);
      return <p key={currency}>{currency} <UiCopy value="· Planned"/> {money(p)} <UiCopy value="· With reserve"/> {money(f.ceiling)} <UiCopy value="· Remaining"/> {money(f.remaining)}
       {f.overrun>0&&<strong className="text-red-800"> <UiCopy value="· Over plan by"/> {money(f.overrun)}</strong>}</p>;
    })}
  </>}
  <div className="flex gap-3 flex-wrap print:hidden"><button onClick={download} className="editorial-button-outline"><UiCopy value="Export comparison CSV"/></button>
  <button onClick={()=>window.print()} className="editorial-button-outline"><UiCopy value="Print journey / Save PDF"/></button></div>
 </section>;
}
