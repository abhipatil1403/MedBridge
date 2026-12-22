import {changes} from "../src/lib/care-preview";
import type {TimelineActivity} from "../src/lib/journey-intelligence";
import assert from "node:assert/strict";
// Synthetic calendar fixtures. Reference relevance is a labelled dependency,
// independent of the preview window. Unrelated events deliberately overlap.
const scenarios=Array.from({length:100},(_,index)=>{
 const rows=Array.from({length:20},(_,i)=>{
 const linked=(i+index)%3===0;
 const offset=linked?((index*7+i*11)%49)-5:((index*13+i*17)%90)-40;
 const active=(index+i)%7!==0;
 const item:TimelineActivity={id:String(i),kind:i%2?"transfer":"consultation",at:new Date(Date.UTC(2030,5,1+offset)).toISOString(),title:"Synthetic",href:"#",overdue:false,status:active?"scheduled":"cancelled"};
 return {item,required:linked&&active};
 });
 return rows;
});
for(const policy of ["All open","Same day","Preview"]){
 let flagged=0,needed=0,hits=0;
 for(const rows of scenarios){
 const items=rows.map(row=>row.item);
 const selected=new Set((policy==="Preview"?changes(items,"2030-06-01","2030-06-04"):items.filter(i=>i.status==="scheduled"&&(policy==="All open"||i.at?.startsWith("2030-06-01")))).map(i=>i.id));
 flagged+=selected.size;
 for(const r of rows)if(r.required){needed++;if(selected.has(r.item.id))hits++}
 }
 assert.ok(needed&&flagged);
 console.log(policy,{review:flagged,missed:needed-hits,precision:(hits/flagged).toFixed(3),recall:(hits/needed).toFixed(3)});
}
