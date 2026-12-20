import {test} from "node:test";
import assert from "node:assert/strict";
import {compareOffers,csvCell,forecast,type Offer} from "../src/lib/journey-planning";
import {visibleCards,allowedDestination} from "../src/lib/assistant-navigation";
const preferences={city:"Pune",days:6,budget:2000,priority:"city" as const,strict:false};
const offer:Offer={id:"1",hospital_id:"A",hospital:{name:"A",city:"Pune"},valid_until:"2030-02-02",total_amount_usd:1700,estimated_stay_days:5,inclusions:["ICU","medications"],exclusions:["Intensive care unit"]};
test("comparison flags conflicting terms and separates unconfirmed offers",()=>{
 const rows=compareOffers([{...offer,id:"2",valid_until:null},offer],preferences,"2030-02-02");
 assert.equal(rows[0].o.id,"1");
 assert.deepEqual(rows[0].questions,["icu"]);
 assert.equal(compareOffers([{...offer,total_amount_usd:null},offer],{...preferences,strict:true},"2030-02-02").length,1);
 assert.equal(compareOffers([offer],{...preferences,strict:true},"2030-02-03").length,0);
});
test("cost planning uses minor units and neutralises formulas",()=>{
 assert.deepEqual(forecast(10001,11200,10),{ceiling:11001,remaining:-199,overrun:1199});
 assert.equal(csvCell(" =1+1"),'"\' =1+1"');
});
test("assistant actions are scoped by role, including family accounts",()=>{
 const cards=[{type:"task_form",route:{kind:"rehabilitation plan"}},{type:"task_form",route:{kind:"travel change"}},{type:"desk_action",category:"branch"}];
 for(const [role,index] of [["patient",1],["doctor",0],["local_partner",2]] as const){
   assert.deepEqual(visibleCards(role,cards),[cards[index]]);
   assert.equal(allowedDestination(role,"/workspace/inbox"),true);
 }
 for(const role of ["family_co_decider","compliance_reviewer","anonymous"]){
   assert.deepEqual(visibleCards(role,cards),[]);
   assert.equal(allowedDestination(role,"/workspace/inbox"),false);
 }
});
