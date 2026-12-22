import type { TimelineActivity } from "./journey-intelligence";
import type { Offer } from "./journey-planning";
import {quoteLabel} from "./care-matching";

export const pending=(status:string)=>! /^(cancelled|canceled|completed|closed|done|declined|withdrawn|refunded|resolved|missed|expired|submitted|delivered)$/i.test(status.trim());
const day=(date:string)=>Date.parse(date.slice(0,10)+"T00:00:00Z");
export function changes(items:TimelineActivity[],oldDate:string,newDate:string){
 const delta=day(newDate)-day(oldDate);
 if(!Number.isFinite(delta)||!delta)return [];
 return items.flatMap(item=>{
  if(!item.at||!pending(item.status)||item.kind==="request"||(item.kind==="recovery"&&item.status!=="pending"))return [];
  const difference=(day(item.at)-day(oldDate))/86400000;
  if(!Number.isFinite(difference)||difference < -2||difference>30)return [];
  const proposed=new Date(day(item.at)+delta).toISOString().slice(0,10);
  return [{...item,proposed,overlap:items.some(other=>other.id!==item.id&&pending(other.status)&&other.at?.slice(0,10)===proposed)}];
 });
}
export function coverage(offers:Offer[]){
 const terms=(values?:string[])=>new Set((values||[]).map(quoteLabel).filter(Boolean));
 const rows=offers.map(o=>({yes:terms(o.inclusions),no:terms(o.exclusions)}));
 return Array.from(new Set(rows.flatMap(r=>[...r.yes,...r.no]))).map(term=>({
 term,values:rows.map(r=>r.yes.has(term)?r.no.has(term)?"Conflicting":"Included":r.no.has(term)?"Excluded":"Unknown")
 }));
}
export function wardSummary(beds:{label:string;allocation:string|null;unavailable:boolean}[]){
 const wards=new Map<string,{total:number;occupied:number;blocked:number}>();
 for(const bed of beds){
 const key=bed.label.includes("/")?bed.label.split("/")[0].trim():"Other";
 const row=wards.get(key)||{total:0,occupied:0,blocked:0};
 row.total++;if(bed.allocation)row.occupied++;else if(bed.unavailable)row.blocked++;
 wards.set(key,row);
 }
 return [...wards];
}
