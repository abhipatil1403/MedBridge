import {quoteLabel} from "./care-matching";
export type Offer={
 id:string;hospital_id:string;hospital:{name:string;city?:string;retrieved_at?:string}|null;
 total_amount_usd:number|null;estimated_stay_days:number|null;valid_until:string|null;
 inclusions?:string[];exclusions?:string[];
};
export type Preferences={city:string;budget:number;days:number;strict:boolean;priority:"cost"|"city"|"stay"};
export function compareOffers(offers:Offer[],preferences:Preferences,today:string){
 const {city,budget,days,strict,priority}=preferences;
 const requested=city.toLowerCase().trim();
 const terms=[...new Set(offers.flatMap(o=>[...(o.inclusions||[]),...(o.exclusions||[])]).map(quoteLabel).filter(Boolean))];
 return offers.map(o=>{
   const price=Number(o.total_amount_usd),stay=Number(o.estimated_stay_days);
   const issues:string[]=[],reasons:string[]=[];
   let score=0;
   function check(key:string,ok:boolean,description:string){
     if(ok){score+=priority===key?2:1;reasons.push(description);}
     else issues.push(description);
   }
   if(requested)check("city",o.hospital?.city?.toLowerCase().trim()===requested,"City · "+(o.hospital?.city||"unknown"));
   if(budget>0)check("cost",price>0&&price<=budget,price>0?(price<=budget?"Within budget":"Over budget"):"Price missing");
   if(days>0)check("stay",stay>0&&stay<=days,stay>0?stay+" days":"Stay unknown");
   const current=!!o.valid_until&&o.valid_until.slice(0,10)>=today;
   if(!current)issues.push(o.valid_until?"Validity date passed":"Confirm validity");
   const questions=terms.filter(term=>{
     const included=o.inclusions?.some(v=>quoteLabel(v)===term);
     const excluded=o.exclusions?.some(v=>quoteLabel(v)===term);
     return !included||!!excluded;
   });
   return {o,score,current,issues,reasons,questions};
 }).filter(r=>!strict||!r.issues.length).sort((a,b)=>Number(b.current)-Number(a.current)||b.score-a.score||a.issues.length-b.issues.length);
}
export function forecast(planned:number,spent:number,reserve:number){
 const ceiling=planned+Math.round(planned*reserve/100);
 return {ceiling,remaining:ceiling-spent,overrun:Math.max(0,spent-planned)};
}
export function csvCell(s:unknown){
 const v=String(s??"");
 return '"'+(/^[\s]*[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"';
}
