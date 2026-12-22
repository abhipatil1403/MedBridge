"use client";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {useLanguage} from "@/context/language-context";
import {responseJson} from "@/lib/http-response";

export function TaskForm({action,route,id,initial}:{initial?:string;action:string;route?:{source:string;kind:string;receiver:string|null};id?:string}){
 const {t}=useLanguage(),router=useRouter();
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const review=route?.kind==="public review";
 const label=action==="create"?"Send request":action==="answer"?"Respond":action[0].toUpperCase()+action.slice(1);
 return <form className="space-y-2" onSubmit={async e=>{
   e.preventDefault();
   const form=e.currentTarget;
   if(busy||!window.confirm(t(label)+"?"))return;
   setBusy(true);
   try{
     await responseJson(await fetch("/api/tasks",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({...Object.fromEntries(new FormData(form)),action,id,source:route?.source,kind:route?.kind,receiver:route?.receiver})}));
     form.reset();setNotice(t("Saved."));router.refresh();
   }catch(err){setNotice((err as Error).message);}finally{setBusy(false);}
 }}>
   {["create","answer"].includes(action)&&<label className="block">{t("Message")}
     <textarea className="editorial-field mt-1" name="body" defaultValue={initial} required maxLength={1200}/>
   </label>}
   {route?.receiver&&<label className="block">{t("Due date")}<input type="date" name="due" className="editorial-field"/></label>}
   {route?.kind==="account closure"&&<label className="block"><input type="checkbox" name="deleteLogin" value="yes"/> <UiCopy value="Request permanent removal of my patient sign-in after admin review. My public reviews will be withdrawn. Clinical, financial and audit records are retained separately. Leave unchecked to request information only."/></label>}
   {review&&<label className="block"><input type="checkbox" name="consent" required value="yes"/> <UiCopy value="I consent to public display of this text without my name after moderation. Leave out identifying and medical details. I can withdraw it here."/></label>}
   <button className="editorial-button-outline" disabled={busy}>{t(label)}</button>
   <FeedbackMessage role="status">{notice}</FeedbackMessage>
 </form>;
}
