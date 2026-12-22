import {build} from "esbuild";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
const built=await build({stdin:{contents:`
import {createRoot} from "react-dom/client";
import {useState} from "react";
import {CarePreview} from "./src/components/care-preview";
import {computeJourneyProgress} from "./src/lib/journey-intelligence";
const stages=["Patient · Case created","Patient · Upload report","Hospital · Verified quote","Patient · Accept quote","Coordinator · Request admission","Hospital · Schedule admission","Hospital · Admit","Hospital · Discharge","Specialist · Follow-up"];
function Demo(){
 const [step,set]=useState(0);
 const progress=computeJourneyProgress({caseId:"demo",documentCount:Number(step>0),verifiedQuoteCount:Number(step>1),acceptedQuoteCount:Number(step>2),latestHospitalEvent:[null,null,null,null,"request","scheduled","admitted","discharge","follow_up"][step],visaStatus:null,completedVisits:0,openObligations:0,overdueCount:0});
 return <><h1>MedBridge India · Local simulation</h1><p>Fictional records only. No accounts, messages, bookings or payments. Navigation is disabled.</p>
 <progress max={progress.total} value={progress.completed}/> {progress.completed} / {progress.total}
 <h2>{stages[step]}</h2>
 {step<8&&<button onClick={()=>set(step+1)}>Next · {stages[step+1]}</button>} <button onClick={()=>set(0)}>Reset</button>
 <CarePreview key={step} items={step<5?[]:[{id:"1",kind:"transfer",title:"Pickup",at:"2030-03-03",status:step>=6?"completed":"pending",href:"#"}]} offers={step<2?[]:[{id:"quote",status:step>2?"accepted":"sent",hospital:{name:"Demo facility"},inclusions:["Room"],exclusions:["Transport"]}]} steps={progress.milestones} docs={[{id:"docs",label:"Report",found:step>0}]} reference="DEMO" caseId="demo" today="2030-03-01" procedure={step>=5?"2030-03-04":""}/></>
}
createRoot(document.querySelector("main")).render(<Demo/>);
`,resolveDir:process.cwd(),loader:"tsx"},jsx:"automatic",bundle:true,write:false,define:{"process.env.NODE_ENV":'"production"'},plugins:[{name:"offline",setup(b){
 b.onResolve({filter:/^(next\/navigation|@\/components\/workspace-link)$/},args=>({path:args.path,namespace:"offline"}));
 b.onLoad({filter:/.*/,namespace:"offline"},()=>({resolveDir:process.cwd(),loader:"tsx",contents:'export const useRouter=()=>({refresh(){}});export default function Link({children}){return <div>{children}</div>}'}));
}}]});
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MedBridge demo</title><style>body{font:16px/1.6 Inter,system-ui;background:#f4f5f4;color:#0b1f3a;margin:4vw auto;max-width:900px;padding:1rem}details,section{border-radius:16px;background:white;padding:1rem;margin:1rem 0;border:1px solid #dce7e3}button{background:#0b5c4c;color:white;border:0;border-radius:30px;padding:12px 20px}summary,button{cursor:pointer}summary{color:#0b5c4c}progress{accent-color:#0b5c4c}input{margin:10px}section>div>label{display:none}</style><main></main><script>'+built.outputFiles[0].text.replaceAll("</script","<\\/script")+"</script>";
await mkdir("output",{recursive:true});
await writeFile("output/care-demo.html",html);
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome"});
try{
 for(const width of [375,1280]){
 const page=await browser.newPage({viewport:{width,height:820}});
 page.setDefaultTimeout(5000);
 await page.setContent(html);
 for(let i=0;i<8;i++){
 await page.getByText(/^Next ·/).click();
 if(i===4){
 await page.getByText("Preview a date change").click();
 await page.locator('input[type=date]').last().fill("2030-03-06");
 await page.getByText(/2030-03-05/).waitFor();
 }}
 assert.equal(await page.locator("progress").getAttribute("value"),"9");
 await page.getByText("Reset").click();
 assert.equal(await page.locator("progress").getAttribute("value"),"1");
 console.log("Local simulation passed",width);
 }
}finally{await browser.close()}
