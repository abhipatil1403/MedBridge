import {supabaseAdmin as db} from "./supabase/admin";
import {validPushEndpoint} from "./push-endpoint";
export async function deliverPush(){
 const priv=process.env.VAPID_PRIVATE_KEY,pub=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,subject=process.env.VAPID_SUBJECT;
 if(!priv||!pub||!subject)return {configured:false};
 const webpush=await import("web-push");
 const {data,error}=await db.from("mb_push").select("owner_id,endpoint,keys,attempts,pending").not("pending","is",null).lt("attempts",3).order("pending").limit(10);
 if(error)throw Error("Push queue unavailable");
 let sent=0;
 await Promise.all(data.map(async sub=>{
   if(!validPushEndpoint(sub.endpoint))return;
   const lock=await db.from("mb_push").update({attempts:sub.attempts+1}).eq("endpoint",sub.endpoint).eq("pending",sub.pending).eq("attempts",sub.attempts).select("endpoint");
   if(!lock.data?.length)return;
   let outcome="failed";
   try{
     await webpush.sendNotification({endpoint:sub.endpoint,keys:sub.keys},"update",{TTL:600,timeout:4500,vapidDetails:{subject,privateKey:priv,publicKey:pub}});
     outcome="accepted";
     await db.from("mb_push").update({pending:null,attempts:0}).eq("endpoint",sub.endpoint).eq("pending",sub.pending);
     sent++;
   }catch(err){
     if([404,410].includes((err as {statusCode:number}).statusCode)){
       outcome="expired";
       await db.from("mb_push").delete().eq("endpoint",sub.endpoint).eq("pending",sub.pending);
     }
   }
   if(lock.data.length)await db.from("mb_push_log").insert({owner_id:sub.owner_id,outcome});
 }));
 return {configured:true,sent};
}
