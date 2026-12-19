import test from "node:test";
import assert from "node:assert/strict";
import { makePlan,planningIntent } from "../src/lib/patient-planning";
import {visibleCards} from "../src/lib/assistant-navigation";

const trip={start:"2028-02-28",days:3,people:2,currency:"USD",city:"Pune",
  care:2500,airfare:300,stay:50,meals:12.5,local:100};
test("one shared room, two return tickets, six meal days and a leap day",()=>{
  const result=makePlan({...trip,day1:"Appointment at 10:30"});
  assert.equal(result.total,3375);
  assert.deepEqual(result.missing,[]);
  assert.equal(result.schedule[1].activity,"Appointment at 10:30");
  assert.equal(result.schedule[2].date,"2028-03-01");
});
test("unknown prices are explicitly excluded and invalid plans rejected",()=>{
  const result=makePlan({...trip,care:"",local:"0"});
  assert.equal(result.total,775);
  assert.deepEqual(result.missing,["Treatment and consultations"]);
  for(const change of [{days:0},{people:-2},{start:"2027-02-29"},{airfare:"10 USD"},{stay:-30}])
    assert.throws(()=>makePlan({...trip,...change}));
});
test("new actions map to their patient workflows",()=>{
  for(const [request,kind] of [
    ["Which reports are still missing?", "documents"],["Remember I prefer Pune","preferences"],
    ["Remind me about my visa","reminder"],["Reschedule tomorrow's consultation","reschedule"],
    ["Compare my shortlisted hospitals","recommend"],["Plan my medical trip to Pune","plan"],
    ["Arrange airport pickup","service"],["Show my action history","history"],
  ]) assert.equal(planningIntent(request),kind);
  for(const role of ["doctor","admin","local_partner","family_co_decider"])
    assert.deepEqual(visibleCards(role,[{type:"patient_action"}]),[]);
});
