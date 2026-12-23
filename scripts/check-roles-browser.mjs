// Staging only. Browser storage states are secrets and must stay outside the repository.
import {chromium,expect} from "@playwright/test";
import {resolve,relative,isAbsolute} from "node:path";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const origin=process.env.MB_TEST_ORIGIN;
if(process.env.MB_TEST_PROJECT!=="disposable"||!origin||new URL(origin).origin!==origin||!origin.startsWith("https://"))throw Error("Use an isolated HTTPS staging origin and MB_TEST_PROJECT=disposable");
const roles=["patient","other","coordinator","doctor","provider_owner","admin","local_partner","case_manager","family_co_decider","compliance_reviewer","driver"];
const files=roles.map(role=>{
 const file=resolve(process.env.MB_TEST_STATES||".",role+".json");
 const from=relative(process.cwd(),file);
 if(!from.startsWith("..")&&!isAbsolute(from))throw Error("Keep states outside the project");
 return file;
});
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome",headless:true});
const pages={}, identities=new Set();
try{
 for(const [i,role] of roles.entries()){
   const context=await browser.newContext({storageState:files[i]});
   const identity=await context.request.get(origin+"/api/auth/current-user");
   const {profile,isAuthenticated}=await identity.json();
   assert.ok(isAuthenticated&&profile?.is_active&&profile?.id,"Missing active staging identity: "+role);
   assert.equal(profile.role,role==="other"?"patient":role);
   assert.ok(!identities.has(profile.id),"Use separate staging accounts for "+role);
   identities.add(profile.id);
   const call=op=>context.request.post(origin+"/api/coordination",{headers:{Origin:origin},data:{op}});
   const analytics=await call("analytics");
   const locations=await call("locations");
   const pending=await call("pending");
   assert.equal(analytics.status(),role==="admin"?200:403,role+" analytics");
   assert.equal(locations.status(),role==="admin"?200:403,role+" location review");
   assert.equal(pending.status(),role==="local_partner"?200:403,role+" partner changes");
   console.log("Verified role and report permissions",role);
   const page=await context.newPage();
   page.on("dialog",d=>d.accept());
   pages[role]=page;
   await page.goto(origin+"/workspace/care-services");
   if(role==="driver"){
     await expect(page).toHaveURL(origin+"/driver");
     await expect(page.getByRole("heading",{name:"Driver payouts"})).toBeVisible();
     for(const path of ["/admin","/partner","/ai","/patient/cases"]){
       await page.goto(origin+path);
       await expect(page).toHaveURL(origin+"/driver");
     }
     continue;
   }
   if(role==="family_co_decider"){
     await expect(page).not.toHaveURL(origin+"/workspace/care-services");
     continue;
   }
   await expect(page.getByRole("heading",{name:"Browser notifications"})).toBeVisible();
   if(role==="admin")await expect(page.getByText("Reconciliation and privacy",{exact:true})).toBeVisible();
   else await expect(page.getByText("Reconciliation and privacy",{exact:true})).toHaveCount(0);
   if(role==="doctor")await expect(page.getByText("Write a public condition guide",{exact:true})).toBeVisible();
   if(role==="provider_owner")await expect(page.getByText("Ward allocations",{exact:true})).toBeVisible();
   if(role==="local_partner")await expect(page.getByText("Driver assignments",{exact:true})).toBeVisible();
   if(["doctor","local_partner","compliance_reviewer"].includes(role)){
     await page.goto(origin+"/workspace/journey");
     await expect(page).not.toHaveURL(origin+"/workspace/journey");
     await expect(page.locator(".care-preview")).toHaveCount(0);
   }
   await page.goto(origin+"/workspace/inbox");
   if(role==="compliance_reviewer")await expect(page).not.toHaveURL(origin+"/workspace/inbox");
   else {
     await expect(page.locator("summary").filter({hasText:"New request"}).first()).toBeVisible();
     await page.locator('a[href*="board=1"]').first().click();
     await expect(page.locator('a[href*="board=0"]').first()).toBeVisible();
     await page.goto(origin+"/workspace/inbox");
   }
 }
 const {patient,coordinator,other}=pages;
 const marker="QA-"+randomUUID();
 await patient.locator("summary").filter({hasText:"New request"}).first().click();
 const route=patient.locator("details details").filter({hasText:"travel change"});
 await expect(route).toHaveCount(1);
 await route.locator("summary").click();
 await route.locator("textarea").fill(marker);
 await route.getByRole("button",{name:"Send request"}).click();
 await expect(patient.locator("article").filter({hasText:marker})).toHaveCount(1);
 await other.reload();
 await expect(other.locator("article").filter({hasText:marker})).toHaveCount(0);
 await coordinator.reload();
 const received=coordinator.locator("article").filter({hasText:marker});
 await received.locator("textarea").fill("Confirmed "+marker);
 await received.getByRole("button",{name:"Respond"}).click();
 await expect(received.getByText("Confirmed "+marker,{exact:true})).toBeVisible();
 await patient.reload();
 const sent=patient.locator("article").filter({hasText:marker});
 await sent.getByRole("button",{name:"Close",exact:true}).click();
 await expect(sent.getByText("closed",{exact:true})).toBeVisible();
 assert.equal(new URL(patient.url()).origin,origin);
 console.log("PASS signed-in staging workflow");
}finally{await browser.close();}
