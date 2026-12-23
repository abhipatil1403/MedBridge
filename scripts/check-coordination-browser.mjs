import {build} from "esbuild";
import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
const fixture=await build({stdin:{contents:`
import {createRoot} from "react-dom/client";
import {PassportAccess,SharedPass,MoveSlot,Changes} from "./src/components/coordination";
import {OperationsInsights} from "./src/components/operations-insights";
import {Waitlist,PackageBuilder,ReportReview,Simulation} from "./src/components/care-tools";
import {TripPlanner,Handover} from "./src/components/journey-extension";
import {RoomGrid} from "./src/components/ops-extension";
import {Devices,CaseReplay,Ward,Receipt,Monitor} from "./src/components/followthrough";
const component={
 "/follow":<><Devices/><CaseReplay id="case"/><Ward beds={[{label:"Room A",allocation:null,unavailable:false},{label:"Room B",allocation:null,unavailable:false}]} select={()=>{}}/><Receipt id="booking" patient/><Monitor/></>,
 "/travel":<><TripPlanner id="c" events={[]} history={[]} today="2030-01-01" offers={[{name:"Branch",amount:800}]}/><Handover owner id="c" hospital="h"/><RoomGrid day="2030-01-01" rooms={["A1"]} slots={[]}/></>,
 "/tools":<><Waitlist id="doc" choose={()=>{}}/><PackageBuilder id="case" offers={[]} today="2030-01-01" budget={0}/><ReportReview/></>,
 "/patient":<><PassportAccess caseId="case"/><Changes caseId="case"/></>,
 "/care-pass":<SharedPass/>,
 "/provider":<MoveSlot id="slot" previous="2030-01-01T00:00:00Z"/>,
 "/partner":<Changes/>,
 "/admin":<OperationsInsights/>
}[location.pathname];
createRoot(document.querySelector("main")).render(component);
`,resolveDir:process.cwd(),loader:"tsx"},jsx:"automatic",bundle:true,write:false,define:{"process.env.NODE_ENV":'"production"'},plugins:[{name:"fixture",setup(b){
 b.onResolve({filter:/^next\/navigation$/},()=>({path:"router",namespace:"fixture"}));
 b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:"export const useRouter=()=>({refresh(){}})"}));
}}]});
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome"});
try{
 for(const width of [375,1280]){
 const page=await browser.newPage({viewport:{width,height:820}});
 page.setDefaultTimeout(6000);
 const token="d".repeat(64), time="2030-01-02T00:00:00Z";
 let active=false,linked=false,moved=false,approved=false;
 page.on("dialog",d=>d.accept());
 await page.route("**/*",async r=>{
   const request=r.request(),url=new URL(request.url());
   if(url.hostname!=="fixture.invalid")return r.abort();
   if(request.method()==="GET")return r.fulfill({contentType:"text/html",body:'<meta name="viewport" content="width=device-width"><main></main><script>'+fixture.outputFiles[0].text.replaceAll("</script","<\\/script")+"</script>"});
   const {op,token:secret}=request.postDataJSON();
   const row={label:"Test service",id:"move",booking:"booking",original:time,proposed:time,before:time,after:time,suggestion:time};
   if(op==="share")active=true;
   if(op==="revoke")active=false;
   if(op==="request")linked=true;
   if(op==="approve")approved=true;
   if(op==="move")moved=true;
   if(op==="view"&&(!active||secret!==token))return r.fulfill({status:403,json:{}});
   const passes=active?[{id:"pass",views:0,expires:time}]:[];
   return r.fulfill({json:({devices:[{id:"mobile",platform:"Android",seen:time}],blockDevice:[],replay:[{event:"Admitted",at:time,responsible:"Hospital"}],floor:{positions:{},appointments:1,offers:3},place:{positions:request.postDataJSON().positions,version:"new"},receipt:{},attest:{state:"received",at:time},monitor:{reviews:[],ledger:[],partners:[]},insights:{hospitals:[],stages:[],unquoted:2,alerts:1},travel:{value:{passport:"2030-03-01"}},handover:{tasks:[]},packages:{services:[],saved:[]},audit:{months:[],cities:[{city:"Pune"}],queue:1},queue:{},join:{id:"entry"},leave:{},share:{token,passes},passes,revoke:[],view:{hospitals:["Test facility"],expires:time},check:{available:true,alternatives:[]},impact:moved&&!linked?[row]:[],dependencies:moved&&!linked?[row]:[],pending:linked&&!approved?[row]:[],analytics:{cases:10,quoted:4,accepted:2,value:600,payments:30000,refunds:1000},locations:[]})[op]??true});
 });
 const goto=path=>page.goto("https://fixture.invalid"+path);
 const click=name=>page.getByRole("button",{name,exact:true}).click();
 await goto("/provider");
 await page.locator("input").fill("2030-01-02T10:00");
 await click("Check availability");await click("Confirm move");
 await page.waitForLoadState("networkidle");assert.ok(moved);
 await goto("/patient");await click("request");
 await page.getByText("Share care passport").click();await click("Create one-hour QR");await page.locator("svg").waitFor();
 await goto("/care-pass#"+token);await page.getByText("Test facility").waitFor();
 await goto("/patient");await page.getByText("Share care passport").click();await click("Revoke");await page.waitForLoadState("networkidle");
 await goto("/care-pass#"+token);await page.getByText(/Link expired/).waitFor();
 await goto("/partner");await click("approve");await page.waitForLoadState("networkidle");assert.ok(approved);
 await goto("/admin");await page.getByText("20.0%").waitFor();await page.getByText("$290.00").waitFor();
 await page.getByText("Revenue, demand and catalogue quality").click();
 await page.getByText("Pune").waitFor();
 await goto("/tools");await click("Notify me of openings");await click("Leave waiting list");
 await page.getByText("Build a care package").click();await page.getByText("A verified quote is required.").waitFor();
 await page.locator("textarea").fill("Date 12/02/2029");await page.locator("li").getByText("Date 12/02/2029").waitFor();await page.locator("section").getByText("Clear").click();
 await goto("/travel");
 await page.getByText("Travel readiness and expiry dates").click();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll("input")).some(i=>i.value==="2030-03-01"));
 await page.getByText(/Compare travel costs/).click();
 await click("Branch · 800");
 await page.getByText(/Scenario estimate.*800/).waitFor();
 await page.getByText("Discharge checklist").click();
 await page.getByLabel("transport",{exact:true}).check();
 await click("Share update");
 await page.getByText("A1",{exact:true}).last().waitFor();
 await goto("/admin");
 await page.getByText("Conversion, bottlenecks and branch activity").click();
 await page.getByPlaceholder(/Ask about revenue/).fill("net revenue");
 await page.getByText(/Net recorded USD.*290/).waitFor();
 await goto("/follow");
 await page.getByText("Recent MedBridge sessions").click();await click("Block");
 await page.getByText("Replay recorded case events").click();await page.getByText(/Admitted/).waitFor();
 await page.getByText("Hospital activity and bed layout").click();
 await click("Edit bed layout");await page.getByRole("button",{name:/Room A/}).click();await page.getByRole("button",{name:/Room B/}).click();await click("Save");
 await page.waitForLoadState("networkidle");
 assert.match(await page.getByRole("button",{name:/Room [AB]/}).first().innerText(),/Room B/);
 await page.getByText("Service receipt").click();await click("Confirm receipt");await page.getByText(/received/).waitFor();
 console.log("Mocked coordination browser checks passed",width);
 await page.close();
 }
}finally{await browser.close()}
