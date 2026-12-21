import test from "node:test";
import assert from "node:assert/strict";
import { ROLE_HOMES } from "../src/lib/auth-navigation";
import { allowedDestination, navigationRequest, rolePages, visibleCards } from "../src/lib/assistant-navigation";

for (const role of Object.keys(ROLE_HOMES)) {
  test(role+" can open its menu by label, including compound labels",()=>{
    for(const {label,href} of rolePages(role)) {
      assert.ok(allowedDestination(role,href),href);
      assert.equal(navigationRequest(role,"Open "+label)?.cards[0].href,href,label);
    }
  });
}
test("cross-role destinations and stale cards are rejected",()=>{
  for (const role of Object.keys(ROLE_HOMES).filter(r=>r!=="admin")) {
    assert.equal(allowedDestination(role,"/admin/agents"),false);
    assert.equal(visibleCards(role,[{type:"navigation",href:"/admin"}]).length,0);
    assert.equal(navigationRequest(role,"Open admin dashboard")?.cards[0].href,ROLE_HOMES[role]);
  }
  for(const [role,path] of [["driver","/partner"],["driver","/workspace/care-services"],["local_partner","/driver"],["patient","/driver"],["doctor","/provider?tab=rfps"],["local_partner","/patient/cases"],["patient","/workspace/team"],["patient","/workspace/operations"],["provider_owner","/ops/cases"],["family_co_decider","/workspace/services"],["doctor","/workspace/journey"],["admin","//example.org"],["patient","/api/ai/sessions"],["unknown","/profile"]])
    assert.equal(allowedDestination(role,path),false,path);
});
test("multiple destinations, contextual case tabs and personal lookups",()=>{
  assert.deepEqual(navigationRequest("patient","Open my reports and payments")?.cards.map(c=>c.href),["/profile/reports","/workspace/finance"]);
  assert.equal(navigationRequest("patient","Open my quotes","abc")?.cards[0].href,"/patient/cases/abc?tab=quotes");
  assert.equal(navigationRequest("patient","Show my appointments"),undefined);
});

test("patients can access their booking queue and case journey",()=>{
  assert.equal(allowedDestination("patient","/workspace/services"),true);
  assert.equal(allowedDestination("patient","/workspace/journey?case=5f78ee50-8d65-4c53-bc36-60d9f4b1db05"),true);
  assert.equal(allowedDestination("family_co_decider","/workspace/journey"),false);
});
