"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { useEffect, useRef, useState } from "react";
import { costs, makePlan } from "@/lib/patient-planning";

export function AssistantActionForm({card,messageId}:{card:any;messageId:string}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const {kind,plan,appointments,listings}=card;
  const [selection,select]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  const [preview,setPreview]=useState<ReturnType<typeof makePlan>>();
  const listing=listings?.find((l:any)=>l.id===selection);
  const timed=kind==="reminder"||kind==="reschedule";
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  if(card.receipt) return <p><UiCopy value="Action status ·"/> {card.receipt.status}. Ask for your action history for details.</p>;
  const labels:Record<string,string>={preferences:"Save preferences",reminder:"Schedule reminder",
    reschedule:"Submit time change request",partner_order:"Submit service request",plan:"Save trip plan"};
  return <form className="ai-patient-form" onSubmit={async e=>{
    e.preventDefault();
    if(done||busy)return;
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    setNotice("");
    setBusy(true);
    try{
      if(timed){
        fields.zone=zone;
        fields.when=new Date(String(fields.when)).toISOString();
      }
      if(plan&&!preview){setPreview(makePlan(fields));return;}
      const res=await fetch("/api/ai/actions",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:card.id,messageId,fields})});
      const result=await res.json();
      if(!res.ok)throw Error(result.error);
      setDone(true);
      setNotice((result.status==="submitted"?"Request submitted. Awaiting provider review.":"Action status: "+result.status+".")+" Reference: "+result.reference);
    }catch(e){setNotice(e instanceof Error?e.message:"Check your action history before retrying.");}
    finally{setBusy(false);}
  }}>
    <fieldset disabled={busy||done}>
      {plan && <>
        <h3><UiCopy value="Trip and budget planner"/></h3>
        {plan.preferences && <p><UiCopy value="Saved preferences ·"/> {plan.preferences}</p>}
        <div className="grid gap-3" onChange={()=>setPreview(undefined)}>
          <label><UiCopy value="Destination"/><input required name="city" maxLength={70} defaultValue={plan.city}/></label>
          <label><UiCopy value="Arrival"/><input required type="date" name="start" defaultValue={plan.start}/></label>
          <label><UiCopy value="Days"/><input required type="number" min={1} max={90} name="days" defaultValue={plan.days}/></label>
          <label><UiCopy value="People including attendants"/><input required type="number" min={1} max={20} name="people" defaultValue={plan.people}/></label>
          <label><UiCopy value="Currency for all amounts"/><input name="currency" required pattern="[A-Za-z]{3}" defaultValue={plan.currency}/></label>
          {Object.entries(costs).map(([key,label])=><label key={key}>{label}<input name={key} type="number" min={0} step="0.01" defaultValue={plan[key]??""} placeholder={uiLabel("Unknown")}/></label>)}
        </div>
        {preview && <>
          <h3>{preview.missing.length?uiLabel("Known subtotal"):uiLabel("Estimated total")} · {preview.currency} {preview.total.toFixed(2)}</h3>
          <p>{preview.days-1} <UiCopy value="nights ·"/> {preview.people} <UiCopy value="travellers."/> {preview.missing.length>0 && "Excluded: "+preview.missing.join(", ")}</p>
          <p><UiCopy value="Adjust each day before saving. These are planning notes only."/></p>
          {preview.schedule.map((day,i)=><label key={day.date}>{day.date}<input maxLength={180} name={"day"+i} defaultValue={plan.schedule?.[i]?.activity||day.activity}/></label>)}
        </>}
      </>}
      {appointments && <label><UiCopy value="Current appointment"/><select required name="appointment" defaultValue="">
        <option value="">Choose appointment</option>{appointments.map((a:any)=><option value={a.id} key={a.id}>{a.doctor?.full_name} · {new Date(a.starts_at).toLocaleString()}</option>)}
      </select></label>}
      {timed && <label>{appointments?uiLabel("Proposed time"):uiLabel("Notify me")} · {zone}<input type="datetime-local" name="when" required/></label>}
      {listings && <>
        <label><UiCopy value="Service"/><select name="listing" value={selection} required onChange={e=>select(e.target.value)}>
          <option value="">Choose a listing</option>
          {listings.map((l:any)=><option value={l.id} key={l.id}>{l.title} · {l.city} · {l.price==null?"Request price":l.currency+" "+l.price+" "+l.price_unit}</option>)}
        </select></label>
        {listing && <p>{listing.business?.name} · {listing.title} · {listing.offer_terms || "Confirm terms with the partner."}</p>}
        {card.preferences && <p><UiCopy value="Private preferences ·"/> {card.preferences}. Include only what you want the partner to see below.</p>}
        <label><UiCopy value="Service date, location and requirements"/><textarea name="text" maxLength={500} required/></label>
        <label><input type="checkbox" required name="consent"/> <UiCopy value="I agree to share my contact details and request with this partner."/></label>
      </>}
      {["preferences","reminder"].includes(kind) && <label>{timed?uiLabel("Reminder text"):uiLabel("Travel and care preferences")}<textarea name="text" defaultValue={card.text} required={timed} maxLength={timed?180:500}/></label>}
      <button className="ai-navigation-pill" type="submit">{busy?uiLabel("Working…"):done?"Recorded":plan&&!preview?"Calculate and preview":labels[kind]}</button>
    </fieldset>
    <FeedbackMessage role="status">{notice}</FeedbackMessage>
  </form>;
}

export function AssistantVoice({onText,language}:{onText:(value:string)=>void;language:string}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const active=useRef<any>(null);
  const [listening,setListening]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>()=>{active.current?.abort();},[]);
  return <><button type="button" className="ai-upload-button" onClick={()=>{
    if(active.current){active.current.stop();return;}
    const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!Speech){setMessage("Voice input is unavailable in this browser. Use keyboard dictation or type instead.");return;}
    setMessage("");
    const rec=new Speech();
    rec.lang=language||navigator.language;
    rec.onresult=(e:any)=>onText(e.results[0][0].transcript);
    rec.onerror=()=>setMessage("Could not hear you. Check microphone access or type instead.");
    rec.onend=()=>{active.current=null;setListening(false);};
    try{rec.start();active.current=rec;setListening(true);}catch{setMessage("Voice input unavailable.");}
  }}>{listening?uiLabel("Stop listening"):uiLabel("Dictate")}</button>
  {message && <FeedbackMessage role="status">{message}</FeedbackMessage>}</>;
}

export function ReadAnswer({text,language}:{text:string;language:string}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [playing,setPlaying]=useState(false);
  const [supported,setSupported]=useState(false);
  useEffect(()=>{
    setSupported("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  },[]);
  useEffect(()=>()=>{if(playing)window.speechSynthesis.cancel();},[playing]);
  if(!supported)return null;
  return <button className="ai-text-button" type="button" onClick={()=>{
    window.speechSynthesis.cancel();
    if(playing){setPlaying(false);return;}
    const voice=new SpeechSynthesisUtterance(text);
    voice.lang=language||navigator.language;
    voice.onend=voice.onerror=()=>setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(voice);
  }}>{playing?uiLabel("Stop reading"):uiLabel("Read aloud")}</button>;
}
