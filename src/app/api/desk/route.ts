import {NextRequest,NextResponse} from "next/server";
import {getActor} from "@/lib/workflow";
import {sameOrigin,limitRequest} from "@/lib/request-security";
import {supabaseAdmin as db} from "@/lib/supabase/admin";

export async function POST(req:NextRequest){
 try{
   sameOrigin(req);
   const a=await getActor();
   if(!a?.is_active)return NextResponse.json({error:"Sign in required"},{status:403});
   await limitRequest("desk:"+a.id);
   const payload=await req.json();
   const {error}=await db.rpc("mb_care_write",{actor:a.id,payload});
   if(error)return NextResponse.json({error:error.code==="P0001"?error.message:error.code==="23505"?"Already recorded.":"Unable to save. Check the details."},{status:400});
   return NextResponse.json({saved:true});
 }catch{return NextResponse.json({error:"Unable to submit. Please retry."},{status:400});}
}
