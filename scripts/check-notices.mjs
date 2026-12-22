import {build} from "esbuild";
import {chromium} from "@playwright/test";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const css=await readFile("src/app/globals.css","utf8");
const fixture=await build({stdin:{contents:`
 import {createRoot} from "react-dom/client";
 import {useState} from "react";
 import {LanguageProvider} from "./src/context/language-context";
 import {EditorialDialog} from "./src/components/editorial-dialog";
 import {FeedbackProvider,FeedbackMessage,notify} from "./src/components/feedback";
 function Demo(){
  const [error,show]=useState("");
  return <EditorialDialog open title="Modal" onClose={()=>{}}>
   <button onClick={()=>show("Access denied")}>Fail</button>
   <button onClick={()=>notify("Successfully saved","success")}>Save</button>
   <FeedbackMessage role="alert">{error}</FeedbackMessage>
  </EditorialDialog>;
 }
 createRoot(document.querySelector("main")).render(<LanguageProvider initialLanguage={document.documentElement.lang} initialMessages={window.dict}><FeedbackProvider><Demo/></FeedbackProvider></LanguageProvider>);
`,resolveDir:process.cwd(),loader:"tsx"},jsx:"automatic",bundle:true,write:false,define:{"process.env.NODE_ENV":'"production"'}});
const browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome",headless:true});
try{
 for(const lang of ["en","ar"]){
   const page=await browser.newPage({viewport:{width:lang==="ar"?375:1240,height:800}});
   page.setDefaultTimeout(6000);
   await page.setContent('<html lang="'+lang+'"><body><main></main></body></html>');
   await page.evaluate(d=>window.dict=d,lang==="en"?{}:JSON.parse(await readFile("public/locales/supplement/ar.json","utf8")));
   await page.addStyleTag({content:css.replace(/^@import.*$/gm,"")+"\n[role=dialog]{position:fixed;inset:0;background:white;z-index:100}*{box-sizing:border-box}"});
   await page.addScriptTag({content:fixture.outputFiles[0].text});
   for(const [text,tone,background] of [["Fail","error","rgb(255, 243, 242)"],["Save","success","rgb(239, 250, 244)"]]){
     await page.getByText(text,{exact:true}).click();
     const toast=page.locator(".feedback-toast.feedback-"+tone);
     await toast.waitFor();
     assert.equal(await toast.evaluate(x=>getComputedStyle(x).backgroundColor),background);
     if(text==="Fail"&&lang==="ar")assert.doesNotMatch(await toast.innerText(),/Access denied/);
     assert.equal(await page.locator('[role=dialog] [role=alert]').count(),0);
     await toast.locator("button").click();
     await toast.waitFor({state:"detached"});
   }
   await page.close();
   console.log(lang+" dialog toast tests passed");
 }
}finally{await browser.close();}
