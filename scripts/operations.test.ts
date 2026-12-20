import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {quoteFields} from "../src/lib/quote-extract";
import {validPushEndpoint} from "../src/lib/push-endpoint";
import {visibleCards} from "../src/lib/assistant-navigation";
import {languages} from "../src/lib/languages";

test("quotation extraction keeps exclusions out of included charges",()=>{
 const fields=quoteFields("Total USD 3500\nIncluded: Room\nNot included: ICU\nValidity: 7 days");
 assert.equal(fields.total,"Total USD 3500");
 assert.equal(fields.includes,"Included: Room");
 assert.equal(fields.excludes,"Not included: ICU");
 assert.equal(quoteFields("Possible costs").total,"");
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
 for(const k of ["Care operations","Browser notifications","Register vehicle","Allocate bed","Record daily assessment","Reconcile settlement"])assert.ok(messages[k],code+" "+k);
 }
});
