export function readiness(value:Record<string,string>,today:string) {
 const end=value.return||"",start=value.departure||"";
 const valid=Boolean(start&&end&&end>=start&&end>=today);
 const issues=["passport","visa","insurance"].map(key=>({key,status:!value[key]?"Missing":!valid?"Check travel dates":value[key]<end?"Expires before return":"Covers return date"}));
 const checks=[valid,...issues.map(i=>i.status==="Covers return date"),value.hotel==="yes",value.pickup==="yes"];
 return {issues,percent:Math.round(100*checks.filter(Boolean).length/checks.length)};
}
export function tripCost(base:number,room:number,nights:number,rooms:number,rides:number,flight:number,people:number) {
 const amounts=[base,room,nights,rooms,rides,flight,people];
 if(!amounts.every(n=>Number.isFinite(n)&&n>=0)||!base||!rooms||!people)return null;
 return Math.round(100*(base+room*nights*rooms+rides+flight*people))/100;
}
export function overlaps(start:string,end:string,from:number,to:number){
 return Date.parse(start)<to&&Date.parse(end)>from;
}
export function extractFields(input:string){
 return input.split(/\r?\n/).flatMap(line=>{
 const m=line.match(/^\s*(invoice(?: number| no\.?)?|total(?: due)?|amount|departure|arrival|expiry|valid until|check[- ]?in|check[- ]?out|date)\s*[:#-]\s*(.+)$/i);
 return m?[{field:m[1],value:m[2],line}]:[];
 }).slice(0,40);
}
