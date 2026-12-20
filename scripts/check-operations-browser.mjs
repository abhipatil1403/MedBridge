// Isolated browser fixture. No real accounts or external traffic.
import {build} from "esbuild";
import {chromium} from "@playwright/test";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const bundle=await build({stdin:{contents:`
 import {createRoot} from "react-dom/client";
 import {QuoteReader} from "./src/components/quote-reader";
 import {OperationForm} from "./src/components/operation-form";
 const kind=location.search.slice(1);
 createRoot(document.getElementById("app")).render(kind?<OperationForm kind={kind} source="fixture"/>:<QuoteReader/>);
`,resolveDir:process.cwd(),loader:"tsx"},plugins:[{name:"router",setup(b){
 b.onResolve({filter:/^next\/navigation$/},()=>({path:"router",namespace:"mock"}));
 b.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:"export const useRouter=()=>({refresh(){}})"}));
}}],jsx:"automatic",bundle:true,write:false,format:"esm",define:{"process.env.NODE_ENV":'"production"'}});
const received=[];
const server=createServer(async(req,res)=>{
 if(req.url==="/bundle.js"){res.setHeader("Content-Type","text/javascript");res.end(bundle.outputFiles[0].contents);return;}
 if(req.url==="/api/operations"){
   let body="";for await(const chunk of req)body+=chunk;
   received.push(JSON.parse(body));res.end('{"id":"fixture"}');return;
 }
 if(/^\/ocr\/[a-z0-9.\-_]+$/i.test(req.url)){
   res.setHeader("Content-Type",req.url.endsWith(".wasm")?"application/wasm":req.url.endsWith(".gz")?"application/octet-stream":"text/javascript");
   try{res.end(await readFile("public"+req.url));}catch{res.writeHead(404);res.end();}return;
 }
 res.setHeader("Content-Type","text/html");res.end('<div id="app"></div><script type="module" src="/bundle.js"></script>');
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({channel:process.env.MB_BROWSER||"chrome",headless:true});
 const page=await browser.newPage();
 await page.route("**/*",r=>r.request().url().startsWith(url)||r.request().url().startsWith("blob:")?r.continue():r.abort());
 page.setDefaultTimeout(12000);
 page.on("pageerror",err=>console.log(err.message));
 page.on("dialog",d=>d.accept());
 await page.goto(url);
 await page.locator("summary").click();
 const image=await page.evaluate(()=>{
   const c=document.createElement("canvas");c.width=840;c.height=140;
   const ctx=c.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,840,140);
   ctx.fillStyle="black";ctx.font="46px Arial";ctx.fillText("Total USD 3500",50,85);
   return c.toDataURL().split(",")[1];
 });
 await page.locator('input[type=file]').setInputFiles({name:"test.png",mimeType:"image/png",buffer:Buffer.from(image,"base64")});
 await page.getByText("Check the text before using it.").waitFor({timeout:60000});
 assert.match(await page.locator("textarea").inputValue(),/3500/);
 for(const kind of ["bed","assessment","invoice","verify"]){
   await page.goto(url+"?"+kind);
   for(const input of await page.locator("input,textarea").all())await input.fill(kind==="verify"?"123456":kind==="assessment"?"4":"Demo");
   await page.locator("button").click();
   await page.getByText("Saved.").waitFor();
   assert.equal(received.at(-1).kind,kind);
 }
 assert.equal(received[1].label,"4/4");
 console.log("PASS local OCR and four operation forms with simulated API");
}finally{await browser?.close();server.close();}
