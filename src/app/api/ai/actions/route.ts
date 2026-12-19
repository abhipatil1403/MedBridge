import { NextRequest, NextResponse } from "next/server";
import { AiError, checkAiRate, getAiActor, ownSession, uuid } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { makePlan } from "@/lib/patient-planning";

export async function POST(req:NextRequest) {
  const fail=(error:string,status=400)=>NextResponse.json({error},{status});
  try {
    if(req.headers.get("origin")!==req.nextUrl.origin || !req.headers.get("content-type")?.startsWith("application/json"))
      return fail("Open this action in MedBridge.",403);
    const actor=await getAiActor();
    if(actor.role!=="patient") return fail("Patient account required.",403);
    await checkAiRate(actor.id);
    const raw=await req.text();
    if(raw.length>30000) return fail("Shorten the request.");
    const {messageId,id,fields}=JSON.parse(raw);
    if(!uuid(messageId)||!uuid(id)||!fields||typeof fields!=="object") return fail("Invalid action.");
    const {data:message,error}=await db.from("ai_messages").select("session_id,cards,source")
      .eq("user_id",actor.id).eq("id",messageId).eq("role","assistant").maybeSingle();
    if(error||!message||message.source==="browser_import") return fail("Action unavailable.",404);
    await ownSession(actor.id,message.session_id);
    const card=message.cards?.find((c:any)=>c.type==="patient_action" && c.id===id);
    if(!card) return fail("Action unavailable.",404);
    let input:Record<string,unknown>={};
    const text=String(fields.text||"").trim().slice(0,500);
    if(card.kind==="plan"){
      try {input=makePlan(fields);} catch(e){return fail((e as Error).message);}
    } else if(card.kind==="preferences") input={text};
    else if(card.kind==="partner_order"){
      const l=card.listings.find((row:any)=>row.id===fields.listing);
      if(!l || fields.consent!=="on" || !text) return fail("Choose a service, give details and agree to contact sharing.");
      input={text,listing:l.id,consent:true,snapshot:{title:l.title,price:l.price,currency:l.currency,
        unit:l.price_unit,terms:l.offer_terms,business:l.business_id,city:l.city}};
    } else if(card.kind==="reminder"||card.kind==="reschedule"){
      const when=Date.parse(fields.when);
      if(!Number.isFinite(when)||when<=Date.now()) return fail("Choose a future time.");
      if(card.kind==="reminder"){
        if(!text || text.length>180) return fail("Add a reminder of up to 180 characters.");
        input={text,when:new Date(when).toISOString()};
      }else{
        const slot=card.appointments.find((a:any)=>a.id===fields.appointment);
        if(!slot || when<Date.now()+3600000 || when>Date.now()+180*86400000) return fail("Choose an appointment and a time between one hour and 180 days from now.");
        const zone=String(fields.zone||"UTC");
        try {new Intl.DateTimeFormat("en",{timeZone:zone});} catch {return fail("Check your device time zone.");}
        input={appointment:slot.id,version:slot.schedule_version,when:new Date(when).toISOString(),zone};
      }
    } else return fail("Unsupported action.");
    const result=await db.rpc("mb_patient_action",{p_actor:actor.id,p_id:id,p_kind:card.kind,p_input:input});
    if(result.error) return fail("Could not save. Check action history before retrying.",503);
    if(result.data.status==="failed") return fail("Request declined. Check for a changed listing, an existing request or an invalid date. Ask for a new action.",409);
    return NextResponse.json({status:result.data.status,reference:result.data.item_id||id});
  } catch(e) {
    return e instanceof AiError ? fail(e.message,e.status) : fail("Could not confirm this action. Check your history.",503);
  }
}
