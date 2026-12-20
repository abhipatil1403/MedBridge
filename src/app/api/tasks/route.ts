import {NextRequest,NextResponse} from "next/server";
import {getActor} from "@/lib/workflow";
import {sameOrigin,limitRequest} from "@/lib/request-security";
import {supabaseAdmin as db} from "@/lib/supabase/admin";

export async function POST(req:NextRequest){
 try{
   sameOrigin(req);
   const a=await getActor();
   if(!a?.is_active)return NextResponse.json({error:"Sign in required"},{status:403});
   await limitRequest("task:"+a.id);
   const p=await req.json();
   if(!p || typeof p!=="object" || JSON.stringify(p).length>5000)return NextResponse.json({error:"Check task details."},{status:400});
   const {data,error}=await db.rpc(p.inventory===true?"mb_pause_resource":"mb_request",{actor:a.id,p});
   if(error)return NextResponse.json({error:error.code==="23505"?"This request is already open.":"Unable to save. Check your assignment and refresh."},{status:400});
   return NextResponse.json({id:data});
 }catch{return NextResponse.json({error:"Unable to save. Retry."},{status:400});}
}
