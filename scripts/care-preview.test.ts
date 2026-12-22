import {test} from "node:test";
import assert from "node:assert/strict";
import {changes,coverage,wardSummary} from "../src/lib/care-preview";
import type {TimelineActivity} from "../src/lib/journey-intelligence";
const event:TimelineActivity={at:"2028-02-28",id:"x",kind:"booking",status:"pending",title:"Stay",overdue:false,href:"/workspace/services"};
test("preview shifts calendar dates across leap days without mutating records",()=>{
 const results=changes([event,{...event,id:"other",at:"2028-03-01"}],"2028-02-28","2028-03-01");
 assert.equal(results[0].proposed,"2028-03-01");assert.equal(results[0].overlap,true);
 assert.equal(event.at,"2028-02-28");
});
test("ignore cancelled, undated, unrelated and already answered activities",()=>{
 assert.deepEqual(changes([{...event,status:"cancelled"},{...event,at:null},{...event,kind:"request"},{...event,kind:"recovery",status:"answered"},{...event,at:"2029-03-04"}],"2028-02-28","2028-02-29"),[]);
 assert.deepEqual(changes([event],"",""),[]);
});
test("quote omissions remain unknown and contradictions are explicit",()=>{
 const base={hospital:null,hospital_id:"h",id:"1",total_amount_usd:null,estimated_stay_days:null,valid_until:null};
 assert.deepEqual(coverage([{...base,inclusions:["room"],exclusions:["room"]},{...base,id:"2"},{...base,id:"3",exclusions:["room"]}])[0].values,["Conflicting","Unknown","Excluded"]);
});
test("count an allocated bed only once",()=>{
 assert.deepEqual(wardSummary([{label:"ICU / 1",allocation:"a",unavailable:true},{label:"ICU / 2",allocation:null,unavailable:true}]),[["ICU",{total:2,blocked:1,occupied:1}]]);
});
