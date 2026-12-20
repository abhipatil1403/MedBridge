import { supabaseAdmin as db } from "./supabase/admin";
import { AiError, ownCase } from "./ai-workspace";
import { cityFromRequest, catalogueScore } from "./ai-search";
import { planningIntent } from "./patient-planning";
import type { AiCard } from "./ai-engine";
import { navCard } from "./assistant-navigation";

type Context = {actor:{role:string;id:string};message:string;currency:string;caseId?:string|null};
export async function patientActions(ctx:Context) {
  if(ctx.actor.role!=="patient") return;
  const text=ctx.message, uid=ctx.actor.id, intent=planningIntent(text);
  const city=cityFromRequest(text.replace(/\bfrom\s+\w+/i,""));
  const action=(kind:string,fields:Record<string,unknown>={})=>({type:"patient_action",kind,id:crypto.randomUUID(),...fields});
  const answer=(content:string,...cards:AiCard[])=>({content,cards});
  if (/\b(my journey|my admission|my expenses|my hospital stay|my trip costs)\b/i.test(text)) {
    const url="/workspace/journey";
    if(!ctx.caseId) return answer("Choose your case to see hospital milestones and recorded trip costs.",navCard("Care journey",url));
    await ownCase(uid,ctx.caseId);
    const events=await db.from("journey_events").select("kind,estimated,actual,currency,occurs_at").eq("case_id",ctx.caseId).order("created_at",{ascending:false});
    if(events.error)throw new AiError("Journey data unavailable.",503);
    const costs:Record<string,number>={};
    for(const event of events.data) if(event.kind==="expense")costs[event.currency]=(costs[event.currency]||0)+Math.round(event.actual*100);
    return answer(["Latest update · "+(events.data[0]?.kind||"No entries"),...Object.entries(costs).map(([code,n])=>"Recorded spending · "+code+" "+(n/100).toFixed(2))].join("\n"),navCard("Care journey",url+"?case="+ctx.caseId));
  }
  if(intent==="history"){
    const {data,error}=await db.from("ai_patient_actions").select("kind,status,details,due_at,created_at,item:workspace_items(status)")
      .eq("user_id",uid).order("created_at",{ascending:false}).limit(30);
    if(error) throw new AiError("Action history is unavailable. Check the assistant migration.",503);
    const rows=(data||[]).filter(r=>!(/my reminders/i.test(text) && r.kind!=="reminder") && !(/saved plans/i.test(text) && r.kind!=="plan"));
    return answer("Recent assistant actions (up to 30)\n"+(rows.map((r:any)=>
      [r.created_at.slice(0,10),r.kind.replaceAll("_"," "),r.item?.status || r.status,
        r.kind==="plan"?r.details.city:r.kind==="preferences"?"":r.details.text,r.due_at].filter(Boolean).join(" · ")).join("\n") || "No matching actions yet."),
      ...rows.filter(r=>r.kind==="plan" && r.status==="saved").slice(0,3).map(r=>action("plan",{plan:r.details})));
  }
  if(intent==="reminder") return answer("Choose a future time in your device’s time zone. Your notification will appear in MedBridge on the next five-minute reminder check.",
    action(intent,{text:text.replace(/^.*?remind me (?:to )?/i,"").slice(0,180)}));
  if(intent==="reschedule"){
    const {data,error}=await db.from("teleconsultations").select("id,starts_at,schedule_version,doctor:doctors(full_name)")
      .eq("patient_id",uid).not("status","in","(cancelled,completed)").gte("starts_at",new Date().toISOString()).order("starts_at").limit(20);
    if(error) throw new AiError("I couldn't load your appointments.",503);
    return data?.length ? answer("Select the appointment and propose a new time. The current appointment remains until the provider confirms a change.",
      action(intent,{appointments:data})) : answer("I found no upcoming scheduled appointments eligible for a change.",navCard("Appointments","/patient/tools/appointments"));
  }
  if(intent==="documents" || intent==="recommend"){
    if(!ctx.caseId) return answer("Select a case in the assistant sidebar so I can check its records.",navCard("My cases","/patient/cases"));
    const c=await ownCase(uid,ctx.caseId);
    if(intent==="documents"){
      const {data,error}=await db.from("case_documents").select("file_name,doc_category").eq("case_id",c.id).eq("uploaded_by",uid);
      if(error) throw new AiError("Case uploads are unavailable.",503);
      const checks:[string,RegExp][]=[["Medical report",/medical_report|report|summary/i],["Passport",/passport/i],["Photo",/photo|portrait/i],["Hospital letter",/invitation|hospital.letter|visa.letter/i]];
      return answer("Case "+c.case_number+" · preliminary checklist based on your upload names and categories. This cannot verify document contents or establish official requirements.\n"+
        checks.map(([name,re])=>name+" — "+(data?.some(d=>re.test(d.doc_category+" "+d.file_name))?"possible match":"no matching upload found")).join("\n"),
        navCard("Review case documents","/patient/cases/"+c.id+"?tab=documents"));
    }
    const ids=c.shortlisted_hospital_ids||[];
    if(!ids.length) return answer("There are no shortlisted hospitals on this case yet.",navCard("Explore hospitals","/hospitals"));
    const {data,error}=await db.from("hospitals").select("id,name,city,slug,summary,accreditations,retrieved_at").in("id",ids)
      .eq("is_active",true).is("deleted_at",null).neq("compliance","BLOCKED").neq("verification","Disputed");
    if(error) throw new AiError("The shortlist is unavailable.",503);
    const quotes=await db.from("quotes").select("hospital_id,total_amount_usd,valid_until").eq("case_id",c.id)
      .eq("is_verified",true).in("status",["sent","accepted"]).order("created_at",{ascending:false});
    if(quotes.error) throw new AiError("Quotes are unavailable.",503);
    const ranked=(data||[]).map(h=>{
      const offer=quotes.data?.find(q=>q.hospital_id===h.id);
      const current=offer && Date.parse(offer.valid_until)>Date.now() && Number(offer.total_amount_usd)>0;
      const reasons=[];
      if((city?[city]:c.preferred_cities||[]).includes(h.city)) reasons.push("preferred city");
      if(c.target_specialty && catalogueScore(c.target_specialty,h.summary||"")>0) reasons.push("specialty mentioned");
      if(current) reasons.push("current verified quote USD "+offer.total_amount_usd);
      const budget=Number(c.budget_max_usd);
      const fit=current&&budget>0?Number(offer.total_amount_usd)<=budget?1:-1:0;
      const score=reasons.length+fit;
      if(fit) reasons.push(fit>0?"within budget":"above budget");
      if(!current) reasons.push("no current verified price");
      return {...h,reasons,score};
    }).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
    return answer("Shortlist ordered by budget fit, matching city, current quotes and specialty mentions in published descriptions. Confirm suitability and costs with each hospital.\n"+
      (ranked.map(h=>h.name+" — "+(h.reasons.join(", ")||"no preference match")).join("\n")||"No published matches."),
      ...ranked.map(h=>navCard(h.name,"/hospitals/"+h.slug)));
  }
  const travel=/\b(flights?|hotels?|accommodation|stays)\b/i.test(text);
  if(!intent && !travel) return;
  const {data:pref,error}=await db.from("ai_patient_actions").select("details").eq("user_id",uid)
    .eq("kind","preferences").eq("status","saved").limit(1).maybeSingle();
  const preferences=pref?.details?.text || "";
  if(intent==="preferences"){
    if(error) throw new AiError("Preferences unavailable. Check the assistant migration.",503);
    return answer("Review your saved preferences. Saving replaces the previous entry. Save a blank entry to clear it.",
      action(intent,{text:/forget/i.test(text)?"":/remember/i.test(text)?text.replace(/^.*?remember\s+(that\s+)?/i,"").slice(0,500):preferences}));
  }
  const cards:AiCard[]=[];
  if(intent==="plan") cards.push(action("plan",{plan:{city,currency:ctx.currency,
    days:Number(text.match(/(\d+)[ -]days?/i)?.[1]||7),people:Number(text.match(/(\d+)\s*(people|adults|travellers)/i)?.[1]||(/with my (wife|husband|attendant)/i.test(text)?2:1)),
    start:text.match(/\d{4}-\d{2}-\d{2}/)?.[0],preferences}}));
  const combined = /\bflights?\b/i.test(text) && /\b(hotels?|accommodation|stays?)\b/i.test(text);
  const categories = combined ? ["Accommodation","Travel agent","Travel platform"] : intent==="service" ? (/interpret/i.test(text)?["Interpretation"]:/transport|airport|ride|pick/i.test(text)?["Transport"]:["Transport","Accommodation","Interpretation","Rehabilitation"])
    : intent==="plan"?["Transport","Accommodation","Travel agent","Travel platform"]:/hotel|accommodation|stays/i.test(text)?["Accommodation"]:["Travel agent","Travel platform"];
  let query=db.from("partner_service_listings").select("id,title,category,city,price,currency,price_unit,offer_terms,business_id,business:partner_businesses!inner(name,status)")
    .eq("status","approved").eq("is_active",true).eq("business.status","approved").in("category",categories)
    .or("offer_expires_at.is.null,offer_expires_at.gt."+new Date().toISOString());
  if(city) query=query.ilike("city",city);
  const listings=await query.order("title").limit(25);
  if(listings.data?.length) cards.push(action("partner_order",{listings:listings.data,preferences}));
  const content=listings.error?"Partner listings are temporarily unavailable.":listings.data?.length?
    "Choose an approved partner listing and review terms before submitting a request. Availability requires confirmation.":
    "No active matching partner listing was found. You can ask the care team for help.";
  if(!listings.data?.length && intent==="service") cards.push(navCard("Travel support","/travel-concierge"));
  return answer(content,...cards);
}
