import {NextRequest,NextResponse} from "next/server";
import {createHash,randomBytes} from "node:crypto";
import {getActor} from "@/lib/workflow";
import {getAiActor,ownSession} from "@/lib/ai-workspace";
import {sameOrigin,limitRequest} from "@/lib/request-security";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {updatePlan} from "@/lib/plan-progress";

const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(status=409)=>reply({error:"Unavailable or changed. Refresh and check permissions and availability."},status);
export async function POST(req:NextRequest){
 try{
  sameOrigin(req);
  const a=await getActor();
  if(!a?.is_active)return fail(403);
  await limitRequest("coordinate:"+a.id,60,60);
  const p=await req.json();
  if(!p||typeof p.op!=="string"||JSON.stringify(p).length>24000)return fail(400);
  if(["devices","blockDevice","impact","floor","place","receipt","attest","monitor","reconcile","replay","replacements"].includes(p.op)){
   let sid:string|null=null;
   if(["devices","blockDevice"].includes(p.op)){
    const {createClient}=await import("@/lib/supabase/server");
    const {data}=await (await createClient()).auth.getClaims();
    if(data?.claims.sub!==a.id||typeof data?.claims.session_id!=="string")return fail(403);
    sid=data.claims.session_id;
   }
   const {data,error}=await db.rpc("mb_followthrough",{actor:a.id,p,sid});
   return error?fail():reply(data);
  }
  if(["travel","preferences","template","handover","insights"].includes(p.op)){
   const allowed=p.op==="insights"?["admin"]:p.op==="template"?["provider_owner"]:p.op==="handover"?["patient","provider_owner"]:["patient"];
   if(!allowed.includes(a.role))return fail(403);
   const {data,error}=await db.rpc("mb_workspace",{actor:a.id,p});
   return error?fail():reply(data);
  }
  if(["join","queue","leave","take","save","delete","packages","audit","commission","route","stops"].includes(p.op)){
   const allowed=["audit","commission"].includes(p.op)?["admin"]:p.op==="route"?["local_partner"]:p.op==="stops"?["driver","local_partner"]:["patient"];
   if(!allowed.includes(a.role))return fail(403);
   const {data,error}=await db.rpc("mb_care_tools",{actor:a.id,p});
   return error?fail():reply(data);
  }
  const roles:Record<string,string[]>={
   analytics:["admin"],locations:["admin"],verify:["admin"],remove:["admin"],
   request:["patient"],withdraw:["patient"],passes:["patient"],dependencies:["patient"],share:["patient"],revoke:["patient"],
   check:["provider_owner"],move:["provider_owner"],approve:["local_partner"],decline:["local_partner"],pending:["local_partner"]
  };
  if(!["view","plan"].includes(p.op)&&(!Object.hasOwn(roles,p.op)||!roles[p.op].includes(a.role)))return fail(403);
  if(p.op==="plan"){
   const ai=await getAiActor();
   if(ai.id!==a.id)return fail(403);
   await ownSession(ai.id,p.id);
   const filter=()=>db.from("mb_plans").select("revision,steps").eq("session_id",p.id).eq("owner_id",a.id).eq("actor_role",a.role);
   const record=await filter().maybeSingle();
   if(record.error)return fail();
   if(p.action==="read")return reply(record.data||{steps:[],revision:null});
   if((record.data?.revision??null)!==p.revision)return fail();
   const steps=updatePlan(record.data?.steps||[],p);
   const payload={steps,revision:crypto.randomUUID(),updated_at:new Date().toISOString()};
   const write=record.data?db.from("mb_plans").update(payload).eq("owner_id",a.id).eq("session_id",p.id).eq("revision",p.revision):db.from("mb_plans").insert({...payload,owner_id:a.id,actor_role:a.role,session_id:p.id});
   const saved=await write.select("revision,steps").single();
   return saved.error?fail():reply(saved.data);
  }
  if(["locations","verify","remove"].includes(p.op)){
   if(a.role!=="admin")return fail(403);
   if(p.op==="locations"){
    const rows=await db.from("hospitals").select("id,name,city,mb_points(lat,lon,evidence,reviewed_at)").eq("is_active",true).is("deleted_at",null).order("name");
    return rows.error?fail():reply(rows.data);
   }
   if(p.op==="remove"){
    const r=await db.from("mb_points").delete().eq("hospital_id",p.id).eq("reviewed_at",p.version).select("hospital_id").single();
    return r.error?fail():reply(true);
   }
   const url=new URL(p.evidence);
   if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.href.length>500||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||p.checked!==true)return fail(400);
   const point={lat:p.lat,lon:p.lon,evidence:url.href,reviewer:a.id,reviewed_at:new Date().toISOString()};
   const q=p.version?db.from("mb_points").update(point).eq("hospital_id",p.id).eq("reviewed_at",p.version):db.from("mb_points").insert({...point,hospital_id:p.id});
   const saved=await q.select("hospital_id").single();
   return saved.error?fail():reply(true);
  }
  const {op,id,previous,start,booking,pass}=p;
  let token;
  if(op==="share")token=randomBytes(32).toString("hex");
  if(op==="view"){
   if(typeof p.token!=="string"||!/^([a-f0-9]{64})$/.test(p.token))return fail(400);
   token=p.token;
  }
  const digest=token?createHash("sha256").update(token).digest("hex"):undefined;
  const r=await db.rpc("mb_coordinate",{actor:a.id,p:{op,id,previous,start,booking,pass,digest,refresh:p.refresh===true}});
  if(r.error)return fail();
  return reply(op==="share"?{token,passes:r.data}:r.data);
 }catch(e){return fail((e as {status?:number})?.status===429?429:403)}
}
