import {randomInt} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {sameOrigin,limitRequest} from "@/lib/request-security";
import {getActor} from "@/lib/workflow";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {validPushEndpoint} from "@/lib/push-endpoint";
import {evaluateRehabAlert} from "@/lib/rehab-library";
const fail=(error:string,status=400)=>NextResponse.json({error},{status});

export async function POST(req:NextRequest){
 try{
   sameOrigin(req);
   const a=await getActor();
   if(!a?.is_active)return fail("Sign in required",403);
   await limitRequest("operations:"+a.id,30,60);
   const p=await req.json();
   if(!p||typeof p.kind!=="string"||JSON.stringify(p).length>5000)return fail("Check details");
   if(p.kind==="extension"){
     const {op,id,task,reference,amount,date,programme,pain,mobility,note}=p;
     if(typeof op!=="string")return fail("Invalid operation");
     const {data,error}=await db.rpc("mb_extension",{actor:a.id,p:{op,id,task,reference,amount,date,programme,pain,mobility,note}});
     if(error){
       if(error.code==="23505")return fail("Already recorded",409);
       return fail(error.code==="P0001"?error.message:"Check details",error.message==="Access denied"?403:400);
     }
     return NextResponse.json({ok:true,data},{headers:{"Cache-Control":"private, no-store"}});
   }
   if(p.kind==="push_choices"){
     if(!Array.isArray(p.muted)||p.muted.length>4||!p.muted.every((v:unknown)=>typeof v==="string"&&["billing","attendance","schedule","other"].includes(v)))return fail("Invalid selection");
     const {error}=await db.from("mb_push_choices").upsert({owner_id:a.id,muted:p.muted});
     if(error)return fail("Preferences unavailable",503);
     return NextResponse.json({ok:true});
   }
   if(p.kind==="record"){
     if(!["patient","provider_owner","doctor"].includes(a.role))return fail("Access denied",403);
     const {action,scope,source,detail,day,amount}=p;
     if(!["rehab","billing"].includes(scope)||typeof source!=="string"||typeof action!=="string")return fail("Invalid record");
     const {data,error}=await db.rpc("mb_record",{actor:a.id,p:{action,scope,source,detail,day,amount}});
     if(error){
       if(error.message==="Access denied")return fail("Access denied",403);
       if(error.code==="23505")return fail("That date or reference has already been recorded.",409);
       return fail(error.code==="P0001"?error.message:"Unable to load or save this record.",400);
     }
     return NextResponse.json({ok:true,data},{headers:{"Cache-Control":"private, no-store"}});
   }
   if(p.kind==="capacity"){
     if(a.role!=="provider_owner"||!a.affiliated_hospital_id)return fail("Hospital access required",403);
     const {op,unit,id,team,case_id,start,end}=p;
     if(!["register","block","restore","book","maintenance","cancel"].includes(op))return fail("Unknown operation");
     if(["book","maintenance"].includes(op)&&![start,end].every(v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)))return fail("Check the date and time");
     const {error}=await db.rpc("mb_capacity",{actor:a.id,p:{op,unit,id,team,case_id,start:start&&start+":00+05:30",end:end&&end+":00+05:30"}});
     if(error)return fail(error.code==="P0001"?error.message:"Check the dates and resource availability.",409);
     return NextResponse.json({ok:true});
   }
   if(p.kind==="push_status"){
     if(!validPushEndpoint(p.endpoint))return fail("Unsupported push provider.");
     const {data,error}=await db.from("mb_push").select("attempts,pending").eq("owner_id",a.id).eq("endpoint",p.endpoint).maybeSingle();
     if(error)return fail("Status unavailable",503);
     const configured=!!(process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT&&process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
     return NextResponse.json({state:!configured?"unconfigured":!data?"disabled":!data.pending?"enabled":data.attempts>=3?"failed":"pending"});
   }
   if(p.kind==="subscribe"||p.kind==="unsubscribe"){
     if(!validPushEndpoint(p.endpoint))return fail("Unsupported push provider.");
     if(p.kind==="unsubscribe"){
       const {error}=await db.from("mb_push").delete().eq("owner_id",a.id).eq("endpoint",p.endpoint);
       if(error)return fail("Could not remove subscription");
     }else{
       if(!process.env.VAPID_PRIVATE_KEY||!process.env.VAPID_SUBJECT||!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY)return fail("Push is not configured.");
       if(!/^[A-Za-z0-9_-]{87}$/.test(p.keys?.p256dh||"")||!/^[A-Za-z0-9_-]{22}$/.test(p.keys?.auth||""))return fail("Invalid browser keys");
       const values={keys:p.keys,pending:new Date().toISOString(),attempts:0};
       const saved=await db.from("mb_push").update(values).eq("owner_id",a.id).eq("endpoint",p.endpoint).select("owner_id");
       if(saved.error)return fail("Could not enable push.");
       if(!saved.data?.length){
         const created=await db.from("mb_push").insert({...values,owner_id:a.id,endpoint:p.endpoint});
         if(created.error)return fail("Could not enable push.",409);
       }
     }
     return NextResponse.json({ok:true});
   }
   if(p.kind==="closure"||p.kind==="retry"){
     if(a.role!=="admin"||p.confirm!=="yes"||!p.source)return fail("Administrator confirmation required",403);
     if(p.kind==="closure"){
       const {data}=await db.from("mb_requests").select("body").eq("id",p.source).eq("kind","account closure").maybeSingle();
       if(!data?.body?.startsWith("[Delete sign-in confirmed] "))return fail("A confirmed deletion request is required.");
       const {error}=await db.rpc("mb_work_write",{actor:a.id,p});
       if(error)return fail("Check the open patient closure request.");
     }
     const {data:job}=await db.from("mb_privacy").select("subject").eq("request",p.source).eq("state","approved").maybeSingle();
     if(!job||job.subject===a.id)return fail("No approved closure found.");
     const {error}=await db.auth.admin.deleteUser(job.subject,true);
     if(error&&error.code!=="user_not_found")return fail("Sign-in disabled. Auth removal pending. Check storage ownership and retry.");
     const saved=await db.from("mb_privacy").update({state:"removed",finished_at:new Date().toISOString()}).eq("request",p.source);
     if(saved.error)return fail("Check removal status before retry.");
     return NextResponse.json({ok:true});
   }
   if(p.kind==="pickup")p.code=String(randomInt(100000,1000000));
   const {data,error}=await db.rpc("mb_work_write",{actor:a.id,p});
   if(error)return fail(error.code==="23505"?"Already recorded or unavailable.":error.code==="P0001"?error.message:"Unable to save. Check all fields.");
   if(!data)return fail("Incorrect or expired code. Five attempts allowed.");
   let thresholdAlert=false;
   if(p.kind==="assessment"&&a.role==="patient"&&p.source&&typeof p.label==="string"){
     const {data:prog}=await db.from("mb_work").select("author,label,note").eq("id",p.source).eq("kind","programme").eq("recipient",a.id).maybeSingle();
     if(prog){
       const check=evaluateRehabAlert(p.label,prog.note);
       if(check.triggered){
         thresholdAlert=true;
         await db.from("notifications").insert({
           user_id:prog.author,
           title:"Rehabilitation review threshold reached",
           body:`A patient assessment in "${prog.label}" reached a configured review threshold. Sign in to review Care operations.`,
           link_url:"/workspace/care-services",
         });
       }
     }
   }
   return NextResponse.json({id:data,thresholdAlert});
 }catch{return fail("Request unavailable. Check your session and retry.");}
}
