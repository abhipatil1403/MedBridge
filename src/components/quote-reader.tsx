"use client";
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
 const [text,set]=useState(""),[busy,start]=useState(false),[notice,say]=useState("");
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
  <p>Runs on this device. Check extracted English text against the original. No upload or change to verified prices.</p>
  <input type="file" aria-label="Quotation" accept="application/pdf,image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{
    const file=e.target.files?.[0];if(!file)return;
    e.target.value="";start(true);set("");say("Reading quotation…");
    try{const result=await extract(file);set(result);say(result.trim()?"Check the text before using it.":"No readable text.");}
    catch(err){say((err as Error).message);}finally{start(false);}
  }}/>
  <p role="status">{notice}</p>
  <textarea className="editorial-field" rows={7} aria-label="Quotation text" placeholder="Or paste quotation text" value={text} onChange={e=>set(e.target.value)}/>
  {text&&<>{rows.map(([key,v])=><p className="whitespace-pre-wrap break-words" key={key}><strong><TranslatedText text={key}/></strong> · {v||"Confirm with hospital"}</p>)}
    <div className="flex flex-wrap gap-3">
      <button type="button" className="editorial-button-outline" onClick={async()=>{
        const draft=rows.map(([k,v])=>`${k}: ${v||"Confirm with hospital"}`).join("\n");
        try{await navigator.clipboard.writeText(draft);say("Copied structured draft. Paste into a clarification request or hospital quote form after verifying.");}
        catch{say("Could not copy automatically. Select and copy the extracted text above.");}
      }}>Copy structured draft</button>
      <button type="button" className="editorial-button-outline" onClick={()=>{set("");say("");}}>Clear quotation</button>
    </div></>}
 </details>;
}
