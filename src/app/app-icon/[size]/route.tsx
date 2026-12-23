
import {readFile} from "node:fs/promises";
import path from "node:path";
export async function GET(_:Request,{params}:{params:Promise<{size:string}>}){
 const size=Number((await params).size);
 if(![192,512].includes(size))return new Response(null,{status:404});
 const logo=await readFile(path.join(process.cwd(),"public","medbridge-logo.webp"));
 const png=await (await import("sharp")).default(logo).resize(size,size,{fit:"contain",background:"white"}).png().toBuffer();
 return new Response(new Uint8Array(png),{headers:{"Content-Type":"image/png","Cache-Control":"public,max-age=86400"}});
}
