"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {TranslatedText} from "@/components/translated-text";
import {useState} from "react";
import {readReportImage} from "@/lib/report-ocr";
import {quoteSummary} from "@/lib/quote-extract";
async function extract(file:File){
 if(file.size>10*1024*1024)throw Error("Choose a file under 10 MB.");
 if(["image/png","image/jpeg","image/webp"].includes(file.type))return readReportImage(file);
 if(file.type!=="application/pdf")throw Error("Choose PDF, PNG, WebP or JPEG.");
 const pdf=await import("pdfjs-dist/legacy/build/pdf.mjs");
 pdf.GlobalWorkerOptions.workerSrc="/ocr/pdf.worker.min.mjs";
 const loading=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
 try{
   const doc=await loading.promise;
   if(doc.numPages>8)throw Error("Split into documents of up to eight pages.");
   let text="";
   for(let i=1;i<=doc.numPages;i++){
     const page=await doc.getPage(i);
     let raw=(await page.getTextContent()).items.map(item=>"str" in item?item.str+(item.hasEOL?"\n":" "):"").join("");
     if(raw.trim().length<25){
       const base=page.getViewport({scale:1});
       const viewport=page.getViewport({scale:Math.min(2,2000/Math.max(base.width,base.height))});
       const canvas=document.createElement("canvas");
       canvas.width=viewport.width;canvas.height=viewport.height;
       await page.render({canvas,canvasContext:canvas.getContext("2d")!,viewport}).promise;
       const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Page unavailable"))));
       raw=await readReportImage(new File([blob],"page.png",{type:"image/png"}));
     }
     text+=raw+"\n";page.cleanup();
   }
   return text.slice(0,40000);
 }finally{await loading.destroy();}
}
export function QuoteReader(){
  const {t:uiLabel}=useInterfaceLanguage();
 const [text,set]=useState(""),[busy,start]=useState(false),[notice,say]=useState("");
 const [changes,change]=useState<Record<string,string>>({});
 const [checked,check]=useState(false);
 function resetDraft(){change({});check(false);say("");}
 const fields=quoteSummary(text);
 const rows:[string,string][]=[
  ["Total",fields.total],
  ["Detected amount",fields.parsedTotal?`${fields.parsedTotal.currency} ${fields.parsedTotal.amount.toLocaleString()}`:""],
  ["Deposit",fields.deposit],
  ["Stay",fields.stay],
  ["Included",fields.includes],
  ["Excluded",fields.excludes],
  ["Validity",fields.validity],
 ];
 return <details className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 print:hidden">
  <summary className="cursor-pointer font-medium"><TranslatedText text="Read a hospital quotation"/></summary>
  <p><UiCopy value="Runs on this device. Check extracted English text against the original. No upload or change to verified prices."/></p>
  <input type="file" aria-label={uiLabel("Quotation")} accept="application/pdf,image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{
    const file=e.target.files?.[0];if(!file)return;
    e.target.value="";start(true);resetDraft();set("");say("Reading quotation…");
    try{const result=await extract(file);set(result);say(result.trim()?"Check the text before using it.":"No readable text.");}
    catch(err){say((err as Error).message);}finally{start(false);}
  }}/>
  <FeedbackMessage role="status">{notice}</FeedbackMessage>
  <textarea className="editorial-field" rows={7} aria-label={uiLabel("Quotation text")} placeholder={uiLabel("Or paste quotation text")} value={text} onChange={e=>{resetDraft();set(e.target.value)}}/>
  {text&&<>{rows.map(([key,v])=><label className="block" key={key}><TranslatedText text={key}/><input className="editorial-field" value={changes[key]??v??""} onChange={e=>{change({...changes,[key]:e.target.value});check(false);say("")}}/></label>)}
    <label className="flex items-center gap-2"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/><UiCopy value="I checked the draft against the original. Hospital verification is still required."/></label>
    <div className="flex flex-wrap gap-3">
      <button type="button" disabled={!checked||busy} className="editorial-button-outline disabled:opacity-50" onClick={async()=>{
        const draft=rows.map(([k,v])=>`${k}: ${(changes[k]??v)||"Confirm with hospital"}`).join("\n");
        try{await navigator.clipboard.writeText(draft);say("Copied structured draft. Paste into a clarification request or hospital quote form after verifying.");}
        catch{say("Could not copy automatically. Select and copy the extracted text above.");}
      }}><UiCopy value="Copy structured draft"/></button>
      <button type="button" className="editorial-button-outline" onClick={()=>{set("");resetDraft();}}><UiCopy value="Clear quotation"/></button>
    </div></>}
 </details>;
}
