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
 import {DispatchControls} from "./src/components/dispatch-controls";
 const day = new Date().toISOString().slice(0,10);
 const appointments = ["02:00","23:30"].map((hour,i)=>({id:String(i),starts_at:day+"T"+hour+":00Z",status:"confirmed",patient:{full_name:"Fixture"+i}}));
 createRoot(document.getElementById("app")).render(<LanguageProvider initialLanguage={document.documentElement.lang} initialMessages={window.labels}>
 <DispatchControls task="trip" trip={{status:"assigned"}}/>
 <ConsultationCalendar appointments={appointments} viewerZone="UTC" canComplete={()=>false} canManage={()=>false} />
 <FinancialPlanner/>
 <PartnerCsvImport businessId="fixture" category="Transport" existingTitles={[]}/>
 </LanguageProvider>);
`,resolveDir:process.cwd(),loader:"tsx"},plugins:[{name:"fixture",setup(b){
 b.onResolve({filter:/workspace-link$|^next\/navigation$/},args=>({path:args.path,namespace:"fixture"}));
 b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export const useRouter=()=>({refresh(){}});export default "a";'}));
}}],jsx:"automatic",bundle:true,write:false,define:{"process.env.NODE_ENV":'"production"'}});
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome",headless:true});
try{
 for(const language of ["en","ar"]){
  const page=await browser.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror",err=>console.error(err.message));
  const requests=[], listings=[];
  await page.route("**/*",route=>{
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
  await page.evaluate(dict=>window.labels=dict,labels);
  await page.addStyleTag({content:css});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.getByText("Fixture1").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"),language==="ar"?"rtl":"ltr");
  for(const width of [360,1440]){
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),language+" overflow "+width);
    assert.ok(await page.getByText("Fixture0").first().isVisible());
    assert.ok(await page.getByText("Fixture1").first().isVisible());
    await page.getByRole("button",{name:labels.Month||"Month",exact:true}).click();
    await page.getByRole("button",{name:labels.Week||"Week",exact:true}).click();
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
  await page.close();
  console.log(language+" calendar, planner and dispatch passed");
 }
}finally{await browser.close();}
