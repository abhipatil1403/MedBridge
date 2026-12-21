import {build} from "esbuild";
import {chromium} from "@playwright/test";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import {resolve} from "node:path";

const from=resolve("src/app/globals.css");
const {css}=await postcss([tailwind()]).process(await readFile(from,"utf8"),{from});
const bundle=await build({stdin:{contents:`
 import {createRoot} from "react-dom/client";
 import {LanguageProvider} from "./src/context/language-context";
 import {ConsultationCalendar} from "./src/components/consultation-calendar";
 import {PartnerCsvImport} from "./src/components/partner-csv-import";
 import {FinancialPlanner} from "./src/components/financial-planner";
 import {FamilyRecovery,SpecialistStatement,ProviderReviews,OperationPicker} from "./src/components/extensions";
 import {CareRecords} from "./src/components/care-records";
 import {PushChoices,PushPreferences} from "./src/components/push-preferences";
 import {DriverLedger} from "./src/components/driver-ledger";
 import {DispatchControls} from "./src/components/dispatch-controls";
 const day = new Date().toISOString().slice(0,10);
 const appointments = ["02:00","23:30"].map((hour,i)=>({id:String(i),starts_at:day+"T"+hour+":00Z",status:"confirmed",patient:{full_name:"Fixture"+i}}));
 createRoot(document.getElementById("app")).render(<LanguageProvider initialLanguage={document.documentElement.lang} initialMessages={window.labels}>
 <DispatchControls task="trip" trip={{status:"assigned"}}/>
 <div id="appointments"><ConsultationCalendar appointments={appointments} viewerZone="UTC" canComplete={()=>false} canManage={()=>false} /></div>
 <div id="driver"><DriverLedger ledger={{shifts:[{id:"s1",name:"Partner",start:day,end:day,state:"offered"}],fees:[{id:"t1",name:"Partner",amount:50,slot:day,state:"reported",reference:"TEST1"}]}}/></div>
 <div id="owner"><DriverLedger owner canOffer ledger={{shifts:[],fees:[{id:"t2",name:"Driver",amount:55,slot:day,state:"due"}]}}/></div>
 <FinancialPlanner/>
 <PartnerCsvImport businessId="fixture" category="Transport" existingTitles={[]}/>
 <PushPreferences/>
 <div id="choices"><PushChoices initial={[]} history={[]}/></div>
 <div id="family"><FamilyRecovery grant="g" owner={false}/></div>
 <div id="fees"><SpecialistStatement admin={false}/></div>
 <div id="lifecycle"><ProviderReviews/></div>
 <div id="picker"><OperationPicker kind="bed"/></div>
 <div id="statement"><CareRecords source="quote" scope="billing" label="Example"/></div>
 <div id="attendance"><CareRecords source="programme" scope="rehab" label="Recovery"/></div>
 </LanguageProvider>);
`,resolveDir:process.cwd(),loader:"tsx"},plugins:[{name:"fixture",setup(b){
 b.onResolve({filter:/workspace-link$|^next\/navigation$/},args=>({path:args.path,namespace:"fixture"}));
 b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export const useRouter=()=>({refresh(){}});export default "a";'}));
}}],jsx:"automatic",bundle:true,write:false,define:{"process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY":'"fixture"',"process.env.NODE_ENV":'"production"'}});
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome",headless:true});
try{
 for(const language of ["en","ar"]){
  const page=await browser.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror",err=>console.error(err.message));
  const updates=[];
  const requests=[], listings=[], push=[];
  await page.route("**/*",route=>{
    if(route.request().url().endsWith("/api/operations")){
      const {kind}=route.request().postDataJSON();
      if(kind==="extension"){
        const body=route.request().postDataJSON();
        updates.push(body);
        const options=[{id:"1",label:"First"},{id:"2",label:"Second"}];
        const data=({consent:{programmes:options},choices:options,statement:[{id:"v",date:"2026-12-01",fee:100,net:85,state:"reported",doctor:"Doctor A"}],providers:[{id:"h",name:"Clinic",type:"hospital",active:true}]})[body.op]??true;
        return route.fulfill({json:{ok:true,data}});
      }
      if(["record","push_choices"].includes(kind)){
        const body=route.request().postDataJSON();
        updates.push(body);
        return route.fulfill({json:{ok:true,data:{base:10000,writable:body.scope==="billing",rows:[]}}});
      }
      push.push(kind);
      return route.fulfill({json:kind==="push_status"?{state:"failed"}:{ok:true}});
    }
    if(route.request().url().endsWith("/api/driver")){
      requests.push(route.request().postDataJSON());
      return route.fulfill({json:{saved:true}});
    }
    if(route.request().url().endsWith("/api/partners")){
      listings.push(route.request().postDataJSON().title);
      return listings.length===2 ? route.fulfill({status:409,json:{error:"Try again"}}) : route.fulfill({json:{saved:true}});
    }
    return route.abort();
  });
  const labels=language==="ar"?JSON.parse(await readFile("public/locales/ar.json","utf8")):{};
  await page.setContent('<html lang="'+language+'"><head><base href="http://localhost/"></head><body><div id="app"></div></body></html>');
  await page.evaluate(dict=>{
    window.labels=dict;
    const endpoint="https://example.invalid/fixture";
    const sub={endpoint,toJSON:()=>({endpoint}),unsubscribe:async()=>true};
    const reg={pushManager:{getSubscription:async()=>sub}};
    Object.defineProperty(navigator,"serviceWorker",{value:{getRegistration:async()=>reg,register:async()=>reg,ready:Promise.resolve(reg)}});
    Object.defineProperty(window,"PushManager",{value:{}});
    Object.defineProperty(window,"Notification",{value:{permission:"granted",requestPermission:async()=>"granted"}});
  },labels);
  await page.addStyleTag({content:css});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.getByText("Fixture1").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"),language==="ar"?"rtl":"ltr");
  for(const width of [360,1440]){
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),language+" overflow "+width);
    assert.ok(await page.getByText("Fixture0").first().isVisible());
    assert.ok(await page.getByText("Fixture1").first().isVisible());
    const calendar=page.locator("#driver .care-dates");
    assert.equal(await calendar.locator(".day-cell").count(),7);
    await calendar.getByRole("button",{name:labels.Month||"Month",exact:true}).click();
    assert.ok(await calendar.locator(".day-cell").count()>=28);
    await calendar.locator(".day-cell").nth(10).click();
    assert.equal(await calendar.locator(".day-cell").nth(10).getAttribute("aria-pressed"),"true");
    await calendar.getByRole("button",{name:labels.List||"List",exact:true}).click();
    assert.ok(await calendar.locator("time").isVisible());
    await calendar.getByRole("button",{name:labels.Week||"Week",exact:true}).click();
    await page.locator("#appointments").getByRole("button",{name:labels.Month||"Month",exact:true}).click();
    await page.locator("#appointments").getByRole("button",{name:labels.Week||"Week",exact:true}).click();
  }
  page.on("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:labels["Start transfer"]||"Start transfer"}).click();
  await page.getByRole("status").first().waitFor();
  assert.deepEqual(requests,[{task:"trip",action:"en_route"}]);
  await page.locator("summary").filter({hasText:"Bulk import"}).click();
  const csv=page.locator("details textarea");
  const row=i=>"Trip "+i+",A local airport transfer service,Pune,India,500,INR,per trip";
  await csv.fill(Array.from({length:26},(_,i)=>row(i)).join("\n"));
  await page.getByText(/at most 25 listings/).waitFor();
  await csv.fill([row(1),row(2)].join("\n"));
  await page.getByRole("button",{name:/Submit 2 valid/}).click();
  await page.getByRole("button",{name:/Submit 1 valid/}).click();
  await page.getByText("Submitted 1 listing(s) for review.",{exact:true}).waitFor();
  assert.deepEqual(listings,["Trip 1","Trip 2","Trip 2"]);
  const driver=page.locator("#driver"),owner=page.locator("#owner");
  const click=(scope,label)=>scope.getByRole("button",{name:labels[label]||label,exact:true}).click();
  assert.equal(await driver.locator('[name="reference"]').count(),0);
  assert.equal(await owner.getByRole("button",{name:labels["Confirm receipt"]||"Confirm receipt",exact:true}).count(),0);
  await click(driver,"Confirm acceptance");
  await click(driver,"Confirm receipt");
  await owner.locator('[name="reference"]').fill("TEST2");
  await click(owner,"Record external payment");
  await owner.getByRole("status").waitFor();
  assert.deepEqual(requests.slice(1),[{action:"accept",shift:"s1"},{action:"receipt",task:"t1",reference:"TEST1"},{action:"report",task:"t2",reference:"TEST2"}]);
  await click(page,"Retry push");
  await page.getByText(labels["Delivery pending"]||"Delivery pending",{exact:true}).waitFor();
  await click(page,"Disable push");
  await page.getByText(labels["Off on this device"]||"Off on this device",{exact:true}).waitFor();
  assert.deepEqual(push,["push_status","subscribe","unsubscribe"]);
  await page.locator("#choices summary").click();
  await page.locator("#choices input").first().uncheck();
  await click(page.locator("#choices"),"Save");
  await page.getByText("Preferences saved.").waitFor();
  assert.deepEqual(updates[0].muted,["billing"]);
  await page.locator("#attendance summary").click();
  await page.locator("#attendance").getByText("No entries yet.").waitFor();
  assert.equal(await page.locator("#attendance form").count(),0);
  await page.locator("#statement summary").click();
  const statement=page.locator("#statement");
  await statement.locator("select").selectOption("refund");
  await statement.locator('[name="amount"]').fill("10.25");
  await statement.locator('[name="detail"]').fill("R1");
  await click(statement,"Save");
  await page.waitForFunction(()=>!document.querySelector("#statement button").disabled);
  assert.ok(updates.some(x=>x.scope==="billing"&&x.action==="refund"&&x.amount==="10.25"&&x.source==="quote"));
  for(const id of ["family","fees","lifecycle","picker"])await page.locator("#"+id+" summary").first().click();
  await page.locator("#family select").selectOption("2");
  await page.locator('#family [name="pain"]').fill("3");
  await page.locator('#family [name="mobility"]').fill("6");
  await page.locator("#family textarea").fill("Test");
  await page.locator("#family form button").click();
  await click(page.locator("#fees"),"Confirm receipt");
  assert.equal(await page.locator("#fees form").count(),0);
  await page.locator("#lifecycle summary").nth(1).click();
  assert.equal(await page.locator("#lifecycle form").count(),2);
  await page.locator("#picker select").selectOption("1");
  await page.locator("#picker form").waitFor();
  assert.ok(updates.some(x=>x.op==="assess"&&x.id==="g"&&x.programme==="2"&&x.pain==="3"));
  assert.ok(updates.some(x=>x.op==="confirmed"&&x.id==="v"));
  await page.close();
  console.log(language+" calendar, planner and dispatch passed");
 }
}finally{await browser.close();}
