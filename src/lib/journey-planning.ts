import {quoteLabel} from "./care-matching";
export type Offer={
 id:string;hospital_id:string;hospital:{name:string;city?:string;retrieved_at?:string|null}|null;
 total_amount_usd:number|null;estimated_stay_days:number|null;valid_until:string|null;
 inclusions?:string[];exclusions?:string[];
};
export type Preferences={
 city:string;budget:number;days:number;strict:boolean;priority:"cost"|"city"|"stay";
 requiredTerms?:string[];
};
export function evidenceCompleteness(o:Offer,today:string){
 const checks:[string,boolean][]=[
  ["Price",Number(o.total_amount_usd)>0],
  ["Stay duration",Number(o.estimated_stay_days)>0],
  ["Validity date",!!o.valid_until],
  ["Inclusions",(o.inclusions?.length||0)>0],
  ["Exclusions listed",(o.exclusions?.length||0)>0],
 ];
 const verifiedAt=o.hospital?.retrieved_at?o.hospital.retrieved_at.slice(0,10):null;
 const fresh=Boolean(verifiedAt && Number.isFinite(Date.parse(verifiedAt)) && (Date.parse(today)-Date.parse(verifiedAt))/86400000<=180);
 checks.push(["Recent hospital record",fresh]);
 const met=checks.filter(([,ok])=>ok).length;
 return {
  percent:Math.round((met/checks.length)*100),
  missing:checks.filter(([,ok])=>!ok).map(([label])=>label),
  fresh,
 };
}
export function compareOffers(offers:Offer[],preferences:Preferences,today:string){
 const {city,budget,days,strict,priority,requiredTerms=[]}=preferences;
 const requested=city.toLowerCase().trim();
 const required=requiredTerms.map(quoteLabel).filter(Boolean);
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
   for(const term of required){
     const included=o.inclusions?.some(v=>quoteLabel(v)===term);
     const excluded=o.exclusions?.some(v=>quoteLabel(v)===term);
     check("term",Boolean(included&&!excluded),included&&!excluded?`Includes ${term}`:excluded?`Excludes ${term}`:`Confirm ${term}`);
   }
   const current=!!o.valid_until&&o.valid_until.slice(0,10)>=today;
   if(!current)issues.push(o.valid_until?"Validity date passed":"Confirm validity");
   const completeness=evidenceCompleteness(o,today);
   if(o.hospital?.retrieved_at&&!completeness.fresh)issues.push("Hospital record older than 180 days");
   const questions=terms.filter(term=>{
     const included=o.inclusions?.some(v=>quoteLabel(v)===term);
     const excluded=o.exclusions?.some(v=>quoteLabel(v)===term);
     return !included||!!excluded;
   });
   return {o,score,current,issues,reasons,questions,completeness};
 }).filter(r=>!strict||!r.issues.length).sort((a,b)=>Number(b.current)-Number(a.current)||b.score-a.score||b.completeness.percent-a.completeness.percent||a.issues.length-b.issues.length);
}
export function forecast(planned:number,spent:number,reserve:number){
 const ceiling=planned+Math.round(planned*reserve/100);
 return {ceiling,remaining:ceiling-spent,overrun:Math.max(0,spent-planned)};
}
export function csvCell(s:unknown){
 const v=String(s??"");
 return '"'+(/^[\s]*[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"';
}
