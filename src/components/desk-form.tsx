"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {responseJson} from "@/lib/http-response";
import {useLanguage} from "@/context/language-context";

const fields:Record<string,string[]>={
 visa:["Status","Reference","Next step","Due date"],
 claim:["Status","Insurer","Reference","Next step","Due date"],
 review:["Doctor rating","Hospital rating"],
 medication:["Medication","Directions","Duration","Review date"],
 exercise:["Exercise","Instructions","Frequency","Review date"],
 note:["Consultation summary","Next steps","Review date"],
 progress:["Status","Progress note"],
 branch:["Branch","City","Address"],
 delegate:["Branch","Staff email","Access"],
 rota:["Branch","Date","Shift"],
 settlement:["Commission percent","Settlement reference"],
};
const labels:Record<string,string>={visa:"Visa tracker",claim:"Insurance claim",review:"Rate this visit",note:"Share consultation notes",exercise:"Assign an exercise",medication:"Share medication instructions",progress:"Report exercise progress",branch:"Add branch",delegate:"Manage branch staff",rota:"Submit shift",settlement:"Record external settlement"};
const save=(category:string,source:string,details:object)=>fetch("/api/desk",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category,source,details})}).then(responseJson);

export function DeskForm({category,source,branch}:{category:string;source:string;branch?:string}){
 const {t}=useLanguage();
 const router=useRouter();
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const options:Record<string,string[]>={
   Status:category==="progress"?["Done","Skipped","Need help"]:["Preparing","Submitted","More information","Approved","Rejected","Closed"],
   Access:["Grant","Revoke"],"Doctor rating":["1","2","3","4","5"],"Hospital rating":["1","2","3","4","5"]
 };
 return <details className="border-t py-3">
   <summary className="cursor-pointer font-medium text-[#0b5c4c]">{t(labels[category])}</summary>
   <form className="mt-3 space-y-3" onSubmit={async e=>{
     e.preventDefault();
     const form=e.currentTarget;
     if(!window.confirm(t("Save this update?")))return;
     setBusy(true);
     try{await save(category,source,Object.fromEntries(new FormData(form)));form.reset();setNotice(t("Saved."));router.refresh();}
     catch(err){setNotice((err as Error).message);}finally{setBusy(false);}
   }}>
     {fields[category].map(name=><label key={name} className="block">{t(name)}
       {options[name]?<select required name={name} defaultValue="" className="editorial-field"><option value="">{t("Choose")}</option>{options[name].map(v=><option key={v} value={v}>{t(v)}</option>)}</select>:
       <input required maxLength={1000} name={name} className="editorial-field" defaultValue={name==="Branch"?branch:undefined}
        readOnly={name==="Branch"&&!!branch} type={/date/i.test(name)?"date":name==="Staff email"?"email":"text"}/>}
     </label>)}
     <button className="editorial-button" disabled={busy}>{t("Save")}</button>
     <FeedbackMessage role="status">{notice}</FeedbackMessage>
   </form>
 </details>;
}
export function TripLocation({source,driver,point}:{source:string;driver:boolean;point?:{Latitude:string;Longitude:string}}){
  const {t:uiLabel}=useInterfaceLanguage();
 const router=useRouter();
 const [sharing,setSharing]=useState(false),[status,setStatus]=useState("");
 useEffect(()=>{
   if(!driver){
     const timer=setInterval(()=>{if(!document.hidden)router.refresh();},60000);
     return ()=>clearInterval(timer);
   }
   if(!sharing)return;
   let active=true;
   const update=()=>navigator.geolocation.getCurrentPosition(async p=>{
     if(!active)return;
     try{
       await save("position",source,{Latitude:String(p.coords.latitude),Longitude:String(p.coords.longitude)});
       if(!active)await save("stop",source,{});
       else setStatus("Position shared at "+new Date().toLocaleTimeString());
     }catch(err){setStatus((err as Error).message);setSharing(false);}
   },()=>{setStatus("Location permission unavailable.");setSharing(false);},{timeout:15000});
   update();
   const timer=setInterval(update,60000);
   return ()=>{active=false;clearInterval(timer);};
 },[driver,sharing,router,source]);
 if(!driver)return point?<a className="partner-text-link" target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/?mlat="+encodeURIComponent(point.Latitude)+"&mlon="+encodeURIComponent(point.Longitude)}><UiCopy value="View recent pickup location on OpenStreetMap"/></a>:<p><UiCopy value="Waiting for a recent location."/></p>;
 return <div className="space-y-2">
   <p><UiCopy value="Share your location with this patient every minute while this page stays open. The last position is visible for up to two minutes."/></p>
   <button className="editorial-button-outline" onClick={async()=>{
     if(!sharing&&navigator.geolocation){setSharing(true);return;}
     setSharing(false);
     try{await save("stop",source,{});setStatus("Sharing stopped.");}catch{setStatus("Could not clear the last position. Retry.");}
   }}>{sharing?uiLabel("Stop sharing"):uiLabel("Share my location")}</button>
   <FeedbackMessage role="status">{status}</FeedbackMessage>
 </div>;
}
