"use client";
import {TranslatedText} from "@/components/translated-text";
import {useState} from "react";
import {responseJson} from "@/lib/http-response";
export function PushPreferences(){
 const [note,set]=useState("");
 async function change(enable:boolean){
   try{
     if(!("serviceWorker" in navigator)||!("PushManager" in window))throw Error("Push unavailable on this device.");
     const key=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
     if(enable&&!key)throw Error("Push configuration is pending.");
     if(enable&&await Notification.requestPermission()!=="granted")throw Error("Browser permission required.");
     await navigator.serviceWorker.register("/medbridge-push.js");
     const worker=await navigator.serviceWorker.ready;
     const current=await worker.pushManager.getSubscription();
     const sub=enable?current||await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key}):current;
     if(sub){
       await responseJson(await fetch("/api/operations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...sub.toJSON(),kind:enable?"subscribe":"unsubscribe"})}));
       if(!enable)await sub.unsubscribe();
     }
     set(enable?"Enabled. The next reminder run will send a test update.":"Disabled on this browser.");
   }catch(err){set((err as Error).message);}
 }
 return <section className="space-y-3">
  <h2 className="text-xl"><TranslatedText text="Browser notifications"/></h2>
  <p>Generic updates only. Disable before sharing this device.</p>
  <button className="editorial-button-outline" onClick={()=>change(true)}><TranslatedText text="Enable push"/></button>{" "}
  <button className="editorial-button-outline" onClick={()=>change(false)}><TranslatedText text="Disable push"/></button>
  <p role="status">{note}</p>
 </section>;
}
