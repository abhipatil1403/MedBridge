import test from "node:test";
import assert from "node:assert/strict";
import {estimate,nextGap,reportLines} from "../src/lib/care-tools";

test("missing prices stay unknown and currencies remain separate",()=>{
 assert.deepEqual(estimate([{id:"x",title:"x",price:2.15,currency:"INR",unit:"night",city:"Pune"}],{x:3,y:1},100),{unknown:1,totals:["USD 100.00","INR 6.45"]});
 assert.deepEqual(reportLines("Header\nResults: 5 mg\nDate 2026-12-01\nFooter"),["Results: 5 mg","Date 2026-12-01"]);
});
test("compare first gap with minute enumeration and naive delayed start",()=>{
 let naive=0;
 for(let i=0;i<200;i++){
 const at=(n:number)=>new Date(n*60000).toISOString();
 const target={id:"target",room:"A",team:"T",starts:at(0),ends:at(20)};
 const slots=Array.from({length:9},(_,j)=>{
 const n=(i*17+j*29)%250;
 return {id:String(j),room:j%2?"B":"A",team:j%3?"T":"X",starts:at(n),ends:at(n+15)};
 });
 const free=(n:number)=>!slots.some(s=>(s.room==="A"||s.team==="T")&&Date.parse(s.starts)<(n+20)*60000&&Date.parse(s.ends)>n*60000);
 let start=i%90;if(!free(start))naive++;
 while(!free(start))start++;
 assert.equal(nextGap(slots,target,i%90).start,start*60000);
 }
 console.log({scenarios:200,naiveConflicts:naive,gapConflicts:0});
});
