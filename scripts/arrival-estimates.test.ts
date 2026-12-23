import assert from "node:assert/strict";
import test from "node:test";
import {waitingTimes} from "../src/lib/arrival-estimates";
test("schedule estimates separate clinicians and ignore cancelled or unconfirmed slots",()=>{
 const now=Date.parse("2030-03-01T09:00:00Z");
 const slot={status:"scheduled",starts_at:new Date(now+600000).toISOString(),doctor_id:"doc",duration_minutes:30};
 const result=waitingTimes([{...slot,id:"A"},{...slot,id:"B",status:"cancelled"},{...slot,id:"C",status:"requested"},{...slot,id:"D"},{...slot,id:"E",doctor_id:"second"},{...slot,id:"F",doctor_id:null}],now);
 assert.deepEqual([...result],[["A",10],["D",40],["E",10]]);
});
