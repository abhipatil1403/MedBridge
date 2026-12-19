import test from "node:test";
import assert from "node:assert/strict";
import { assistantDestination } from "../src/lib/assistant-destinations";

test("Pune travel request and follow-up prepare both searches", () => {
  const first = assistantDestination("Find the flights best for pune and stays as well")!;
  assert.match(first.content,/departure airport/);
  assert.equal(first.cards.length,2);
  const next = assistantDestination("From Dubai 2028-03-01 to 2028-03-15 for 2 adults",first.cards)!;
  assert.deepEqual(next.cards.map(c => {
    const q = new URL(c.href,"https://example.org").searchParams;
    assert.equal(q.get("to"),"PNQ");
    assert.equal(q.get("from"),"DXB");
    assert.equal(q.get("depart"),"2028-03-01");
    assert.equal(q.get("end"),"2028-03-15");
    assert.equal(q.get("people"),"2");
    return q.get("tab");
  }),["flights","hotels"]);
  assert.equal(assistantDestination("Show hospitals in Pune",first.cards),undefined);
});

test("travel does not capture treatment stays or guess unsupported cities",()=>{
  assert.equal(assistantDestination("How long is the hospital stay in Pune?"),undefined);
  assert.equal(assistantDestination("Hotels in Pune")!.cards.length,1);
  assert.equal(assistantDestination("Flights from Delhi to Pune")!.cards[0].href.includes("to=PNQ"),true);
  assert.match(assistantDestination("Flights to Kochi")!.content,/Available cities/);
  assert.match(assistantDestination("Flights to Pune 2028-02-31")!.content,/calendar dates/);
});

test("patient controls open the correct workspace without executing actions",()=>{
  for(const [request,path] of [["Open family access","/workspace/caregivers"],["Show me my payments","/workspace/finance"],["Open my reports","/profile/reports"],["Open neurorehab","/neuro-rehab"]]){
    assert.equal(assistantDestination(request)!.cards[0].href,path);
  }
});
