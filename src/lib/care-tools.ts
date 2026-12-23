export type Block={id:string;room:string;team:string|null;starts:string;ends:string};
export function nextGap(slots:Block[],target:Block,delay:number){
 const length=Date.parse(target.ends)-Date.parse(target.starts);
 let start=Date.parse(target.starts)+delay*60000;
 const conflicts=slots.filter(s=>s.id!==target.id&&(s.room===target.room||!!target.team&&target.team===s.team)).sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts));
 const blockers:string[]=[];
 for(const s of conflicts){
   if(Date.parse(s.starts)>=start+length)break;
   if(Date.parse(s.ends)>start){start=Date.parse(s.ends);blockers.push(s.id)}
 }
 return {start,end:start+length,blockers};
}
export type Service={id:string;city:string;title:string;currency:string;price:number|null;unit:string};
export function estimate(services:Service[],items:Record<string,number>,usd:number|null){
 const sums=new Map<string,number>();let unknown=0;
 if(usd&&usd>0)sums.set("USD",Math.round(usd*100));else unknown++;
 for(const [key,n] of Object.entries(items)){
 const s=services.find(x=>x.id===key);
 if(!s||s.price==null||!s.currency){unknown++;continue}
 sums.set(s.currency,(sums.get(s.currency)||0)+Math.round(s.price*100)*n);
 }
 return {unknown,totals:Array.from(sums,([currency,cents])=>currency+" "+(cents/100).toFixed(2))};
}
export function reportLines(text:string){
 return text.split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&/\b(?:impression|findings|conclusion|recommendations?|follow[- ]?up|date|reference|results?)\b|\d\s*(?:mg|mmol|g\/|%|mm\b)|\d{1,4}[-/]\d{1,2}[-/]\d{1,4}/i.test(x)).slice(0,40);
}
