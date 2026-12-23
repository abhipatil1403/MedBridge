import {test} from "node:test";
import assert from "node:assert/strict";
import {updatePlan} from "../src/lib/plan-progress";

test("answers require review before dependent steps are unlocked",()=>{
 let steps=updatePlan([],{action:"create",lines:["Collect options","Check schedule","[1,2] Prepare request"]});
 assert.deepEqual(steps.map(s=>s.after),[[],[0],[0,1]]);
 assert.throws(()=>updatePlan(steps,{action:"start",index:1}));
 steps=updatePlan(steps,{action:"start",index:0});
 assert.throws(()=>updatePlan(steps,{action:"clear"}));
 assert.throws(()=>updatePlan(steps,{action:"confirm",index:0}));
 steps=updatePlan(steps,{action:"answered",index:0});
 assert.throws(()=>updatePlan(steps,{action:"start",index:1}));
 steps=updatePlan(steps,{action:"confirm",index:0});
 assert.equal(updatePlan(steps,{action:"start",index:1})[1].state,"running");
 assert.throws(()=>updatePlan(steps,{action:"start",index:2}));
});
test("retry limit survives serialisation and expired runs can be resumed",()=>{
 let steps=updatePlan([],{action:"create",lines:["Check availability"]});
 steps=updatePlan(steps,{action:"start",index:0},100);
 assert.throws(()=>updatePlan(steps,{action:"start",index:0},101));
 for(let attempt=2;attempt<=4;attempt++){
  steps=updatePlan(JSON.parse(JSON.stringify(steps)),{action:"start",index:0},200000);
  assert.equal(steps[0].attempts,attempt);
  steps=updatePlan(steps,{action:"failed",index:0});
 }
 assert.throws(()=>updatePlan(steps,{action:"start",index:0}));
});
test("reject cycles, invalid references and oversized plans",()=>{
 for(const lines of [["[1] cycle"],["first","[3] forward"],["first","[0] invalid"],[" "],Array(13).fill("step")])
 assert.throws(()=>updatePlan([],{action:"create",lines}));
});
