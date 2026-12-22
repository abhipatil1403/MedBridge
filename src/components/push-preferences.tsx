"use client";
import {useLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {TranslatedText} from "@/components/translated-text";
import {useEffect,useState} from "react";
import {responseJson} from "@/lib/http-response";
export function PushPreferences(){
 const {t}=useLanguage();
 const [busy,setBusy]=useState(false);
 const [note,set]=useState("");
 const [state,setState]=useState<"failed"|"pending"|"checking"|"unsupported"|"unconfigured"|"denied"|"enabled"|"disabled">("checking");
 useEffect(()=>{
   let active=true;
   async function inspect(){
     if(typeof window==="undefined"||!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){
       if(active)setState("unsupported");return;
     }
     if(!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY){if(active)setState("unconfigured");return;}
     if(Notification.permission==="denied"){if(active)setState("denied");return;}
     try{
       const reg=await navigator.serviceWorker.getRegistration("/medbridge-push.js");
       const sub=reg?await reg.pushManager.getSubscription():null;
       const result=sub?await responseJson(await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"push_status",endpoint:sub.endpoint})})):null;
       if(active)setState(result?.state||"disabled");
     }catch{if(active)setState("failed");}
   }
   inspect();
   return ()=>{active=false;};
 },[]);
 async function change(enable:boolean){
   if(busy)return;
   setBusy(true);
   try{
     if(!("serviceWorker" in navigator)||!("PushManager" in window))throw Error("Push unavailable on this device.");
     const key=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
     if(enable&&!key)throw Error("Push configuration is pending.");
     if(enable&&await Notification.requestPermission()!=="granted"){setState("denied");throw Error("Browser permission required.");}
     await navigator.serviceWorker.register("/medbridge-push.js");
     const worker=await navigator.serviceWorker.ready;
     const current=await worker.pushManager.getSubscription();
     const sub=enable?current||await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key}):current;
     if(sub){
       await responseJson(await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...sub.toJSON(),kind:enable?"subscribe":"unsubscribe"})}));
       if(!enable)await sub.unsubscribe();
     }
     setState(enable?"pending":"disabled");
     set("");
   }catch(err){set((err as Error).message);}finally{setBusy(false);}
 }
 const badgeLabel=state==="pending"?"Delivery pending":state==="failed"?"Delivery failed":state==="enabled"?"Enabled on this device":state==="denied"?"Blocked in browser settings":state==="unsupported"?"Unavailable on this device":state==="unconfigured"?"Configuration pending":state==="checking"?"Checking status":"Off on this device";
 const badgeTone=state==="enabled"?"border-[#0B5C4C]/30 bg-[#eff7f3] text-[#0B5C4C]":"border-slate-200 bg-[#FAFAF9] text-[#475569]";
 return <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 className="text-xl font-medium text-[#0B1F3A]"><TranslatedText text="Browser notifications"/></h2>
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${badgeTone}`}><TranslatedText text={badgeLabel}/></span>
  </div>
  <p className="text-slate-600"><TranslatedText text="Generic updates only. Disable before sharing this device."/></p>
  <div className="flex flex-wrap gap-2">
    <button type="button" className="editorial-button-outline" disabled={busy||state==="checking"||state==="pending"||state==="enabled"||state==="unsupported"||state==="unconfigured"} onClick={()=>change(true)}><TranslatedText text={state==="failed"?"Retry push":"Enable push"}/></button>
    <button type="button" className="editorial-button-outline" disabled={busy||state==="checking"||state==="unsupported"||state==="disabled"} onClick={()=>change(false)}><TranslatedText text="Disable push"/></button>
  </div>
  {state==="enabled"&&<button className="partner-text-link" type="button" disabled={busy} onClick={async()=>{
    setBusy(true);set("");
    try{
      const reg=await navigator.serviceWorker.getRegistration("/medbridge-push.js");
      if(!reg?.active||Notification.permission!=="granted")throw Error();
      await reg.showNotification("MedBridge India",{body:t("Local notification test"),tag:"medbridge-local-test"});
      set("Test submitted to this browser. Remote delivery is unverified.");
    }catch{set("Unable to show a local notification.")}finally{setBusy(false)}
  }}>{t("Test this device")}</button>}
  <FeedbackMessage role="status">{note}</FeedbackMessage>
 </section>;
}

export function PushChoices({initial,history}:{initial:string[];history:{outcome:string;happened_at:string}[]}){
 const [muted,setMuted]=useState(initial);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState("");
 return <details className="mt-2 rounded-2xl border border-slate-200 bg-white p-5">
   <summary className="cursor-pointer font-medium text-[#0B5C4C]"><UiCopy value="Push preferences and recent attempts"/></summary>
   <p className="my-3"><UiCopy value="Choose future alerts for all your registered devices. In-app notifications and previously queued alerts stay unchanged."/></p>
   <form onSubmit={async e=>{
     e.preventDefault();
     setBusy(true);setStatus("");
     try{
       const res=await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"push_choices",muted})});
       if(!res.ok||!(await res.json()).ok)throw Error();
       setStatus("Preferences saved.");
     }catch{setStatus("Changes were not saved. Retry.");}
     finally{setBusy(false);}
   }}>
     <fieldset disabled={busy} className="mb-3 grid gap-3 sm:grid-cols-2">
       {Object.entries({billing:"Hospital statements",attendance:"Rehabilitation attendance",schedule:"Theatre schedule",other:"All other alerts"}).map(([key,label])=>
         <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={!muted.includes(key)} onChange={e=>setMuted(e.target.checked?muted.filter(v=>v!==key):[...muted,key])}/>{label}</label>)}
     </fieldset>
     <button disabled={busy} className="editorial-button"><TranslatedText text="Save"/></button>
     <FeedbackMessage role="status">{status}</FeedbackMessage>
   </form>
   <p className="my-3"><UiCopy value="Latest attempts across devices. Accepted means the push service received the request. Receipt on the device is unknown."/></p>
   {!history.length&&<p><UiCopy value="No recorded attempts."/></p>}
   {history.map((row,i)=><p key={i} className="border-t py-2">{new Date(row.happened_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} <UiCopy value="IST ·"/> {row.outcome}</p>)}
 </details>;
}
