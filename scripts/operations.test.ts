import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {quoteFields,parseQuoteAmount,quoteSummary} from "../src/lib/quote-extract";
import {summarizeRehabProgramme,vehicleExpiryStatus,parseSettlementNote,extractGuideSources,guideFreshnessLabel} from "../src/lib/operations-metrics";
import {validPushEndpoint} from "../src/lib/push-endpoint";
import {visibleCards,navigationRequest} from "../src/lib/assistant-navigation";
import {languages} from "../src/lib/languages";

test("quotation extraction keeps exclusions out of included charges",()=>{
 const fields=quoteFields("Total USD 3500\nIncluded: Room\nNot included: ICU\nValidity: 7 days");
 assert.equal(fields.total,"Total USD 3500");
 assert.equal(fields.includes,"Included: Room");
 assert.equal(fields.excludes,"Not included: ICU");
 assert.equal(quoteFields("Possible costs").total,"");
});
test("quotation amount parser and summary handle ISO codes, symbols and deposit",()=>{
 assert.deepEqual(parseQuoteAmount("Total USD 3,500.50"),{currency:"USD",amount:3500.5});
 assert.deepEqual(parseQuoteAmount("Package cost: ₹125000"),{currency:"INR",amount:125000});
 assert.equal(parseQuoteAmount("Ask hospital for pricing"),null);
 const summary=quoteSummary("Grand total: EUR 4200\nDeposit: EUR 500\nHospital stay: 5 days");
 assert.deepEqual(summary.parsedTotal,{currency:"EUR",amount:4200});
 assert.deepEqual(summary.parsedDeposit,{currency:"EUR",amount:500});
 assert.equal(summary.stay,"Hospital stay: 5 days");
});
test("rehabilitation summary calculates averages, latest entry and overdue flag",()=>{
 const empty=summarizeRehabProgramme([],"2026-12-01","active","2026-12-20");
 assert.equal(empty.count,0);
 assert.equal(empty.overdue,true);
 const summary=summarizeRehabProgramme([
   {label:"7/4",due:"2026-12-18"},
   {label:"4/8",due:"2026-12-19"},
   {label:"invalid",due:"2026-12-20"},
 ],"2026-12-25","active","2026-12-20");
 assert.equal(summary.count,2);
 assert.equal(summary.latestPain,4);
 assert.equal(summary.latestMobility,8);
 assert.equal(summary.avgPain,5.5);
 assert.equal(summary.avgMobility,6);
 assert.equal(summary.overdue,false);
});
test("vehicle expiry status detects expired, expiring soon and valid records",()=>{
 assert.equal(vehicleExpiryStatus("2026-12-19","2026-12-20").status,"expired");
 assert.equal(vehicleExpiryStatus("2027-01-10","2026-12-20").status,"expiring_soon");
 assert.equal(vehicleExpiryStatus("2027-06-01","2026-12-20").status,"valid");
 assert.equal(vehicleExpiryStatus(null,"2026-12-20").status,"unknown");
});
test("settlement statement parser reads structured totals safely",()=>{
 assert.deepEqual(parseSettlementNote("Gross INR 200 · Fee 20 · Net 180"),{currency:"INR",gross:"200",fee:"20",net:"180"});
 assert.equal(parseSettlementNote("Manual note"),null);
});
test("guide source extractor keeps only HTTPS links and flags stale reviews",()=>{
 const sources=extractGuideSources("Summary https://www.who.int/health-topics, http://insecure.example and javascript:alert(1) https://www.who.int/health-topics");
 assert.deepEqual(sources,["https://www.who.int/health-topics"]);
 assert.equal(guideFreshnessLabel("2026-01-01T00:00:00Z","2026-12-20").stale,true);
 assert.equal(guideFreshnessLabel("2026-12-01T00:00:00Z","2026-12-20").stale,false);
});
test("assistant aliases route safely to care operations without relaxing staff routes",()=>{
 assert.equal(navigationRequest("patient","Open operations")?.cards[0].href,"/workspace/care-services");
 assert.equal(navigationRequest("doctor","Open inbox")?.cards[0].href,"/workspace/inbox");
 assert.equal(navigationRequest("family_co_decider","Open operations")?.cards[0].href,"/patient/cases");
});
test("push endpoints are restricted to known browser hosts",()=>{
 assert.ok(validPushEndpoint("https://fcm.googleapis.com/fcm/send/example"));
 for(const value of ["http://fcm.googleapis.com/test","https://example.com/push","https://fcm.googleapis.com.example.org/test","https://user@fcm.googleapis.com/test",undefined])assert.equal(validPushEndpoint(value),false);
});
test("operations assistant filters forms for every role",()=>{
 const allowed={admin:["invoice"],doctor:["programme","guide"],patient:["assessment"],local_partner:["vehicle"],provider_owner:["bed"],family_co_decider:[],coordinator:[],case_manager:[],compliance_reviewer:[]};
 const cards=Object.values(allowed).flat().map(kind=>({kind,type:"operation_form"}));
 for(const [role,actions] of Object.entries(allowed))assert.deepEqual(visibleCards(role,cards).map(c=>c.kind),actions);
});
test("operations core labels are present for each locale",()=>{
 for(const {code} of languages.filter(l=>l.code!=="en")){
 const messages=JSON.parse(readFileSync("public/locales/"+code+".json","utf8"));
 for(const k of ["Care operations","Browser notifications","Register vehicle","Allocate bed","Record daily assessment","Reconcile settlement","Active programmes","Expiring within 30 days","Enabled on this device","Detected amount","Peer-reviewed condition guides"])assert.ok(messages[k],code+" "+k);
 }
});
