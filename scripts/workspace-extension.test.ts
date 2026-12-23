import assert from "node:assert/strict";
import test from "node:test";
import {tripCost,readiness,overlaps,extractFields} from "../src/lib/workspace-extensions";
test("a travel checklist compares expiry to return and rejects reversed ranges",()=>{
 const v={departure:"2030-02-02",return:"2030-02-04",passport:"2030-02-04",visa:"2030-03-01",insurance:"2030-03-02",pickup:"yes",hotel:"yes"};
 assert.equal(readiness(v,"2030-01-01").percent,100);
 assert.equal(readiness({...v,return:"2030-02-01"},"2030-01-01").percent,33);
 assert.equal(readiness({...v,passport:"2030-02-03"},"2030-01-01").issues[0].status,"Expires before return");
});
test("room costs and traveller costs have distinct multipliers",()=>{
 assert.equal(tripCost(1000,20,3,2,50,100,3),1470);
 assert.equal(tripCost(0,20,3,2,50,100,3),null);
 assert.equal(tripCost(1,1,-1,1,0,1,1),null);
});
test("occupancy uses exclusive checkout times",()=>{
 const a="2030-01-01",b="2030-01-03";
 assert.ok(overlaps(a,b,Date.parse("2030-01-02"),Date.parse(b)));
 assert.ok(!overlaps(a,b,Date.parse(b),Date.parse("2030-01-04")));
});
test("excerpts identify literal fields and keep original lines",()=>{
 assert.deepEqual(extractFields("Invoice No: X17\nUnrelated text\nTotal: INR 230").map(v=>v.line),["Invoice No: X17","Total: INR 230"]);
});
