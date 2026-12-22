import {LiveReview} from "@/components/care-preview";
import {UiCopy} from "@/components/ui-copy";
import {redirect} from "next/navigation";
import {getActor} from "@/lib/workflow";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {PortalShell,type PortalRole} from "@/components/portal-shell";
import {TaskForm} from "@/components/task-form";
import {TranslatedText as T} from "@/components/translated-text";

export default async function Inbox({searchParams}:{searchParams:Promise<{page?:string;state?:string;board?:string}>}){
 const a=await getActor();
 if(!a?.is_active||!["patient","provider_owner","local_partner","coordinator","case_manager","admin","doctor"].includes(a.role))redirect("/profile");
 const params=await searchParams;
 const board=params.board==="1";
 const page=Math.max(0,Math.trunc(Number(params.page)||0));
 const state=["open","answered","closed","withdrawn","published","declined"].includes(params.state||"")?params.state:"";
 let query=db.from("mb_inbox").select("*").eq("viewer",a.id);
 if(state)query=query.eq("state",state);
 const [tasks,routes]=await Promise.all([
   query.order("changed_at",{ascending:false}).range(page*30,page*30+30),
   db.from("mb_routes").select("*").eq("sender",a.id).order("kind")
 ]);
 if(tasks.error||routes.error)throw Error("Task inbox unavailable. Check the follow-through migration.");
 const ids=[...new Set<string>(routes.data.map(v=>v.receiver).filter(Boolean))];
 const people=ids.length?await db.from("user_profiles").select("id,full_name,role").in("id",ids).eq("is_active",true):null;
 if(people?.error)throw Error("Unable to verify recipients");
 const names=new Map(people?.data?.map(p=>[p.id,p.full_name||p.role]));
 const card="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 break-words";
 return <PortalShell role={(a.role==="case_manager"?"coordinator":a.role) as PortalRole} title="Task inbox">
   <div className="space-y-5 text-sm">
   <details className={card}>
    <summary className="cursor-pointer text-lg"><T text="New request"/></summary>
    <p><UiCopy value="Recipients come from current assignments. Keep sensitive documents in your private vault. An account closure request starts a manual review."/></p>
    {routes.data.map((route,i)=><details className="border-t py-3" key={i}>
     <summary className="cursor-pointer capitalize">{route.kind} · {route.label} {route.source.slice(0,8)} · {route.receiver?String(names.get(route.receiver)||"Assigned team"):"Admin review"}</summary>
     <TaskForm action="create" route={route}/>
    </details>)}
   </details>
   <LiveReview/>
   <a className="editorial-button-outline ms-3" href={"?page="+page+"&state="+state+"&board="+(board?"0":"1")}><T text={board?"List":"Board"}/></a>
   <nav className="flex gap-3 flex-wrap">{["","open","answered","closed","withdrawn","published","declined"].map(s=>
     <a key={s} className={state===s?"editorial-button":"editorial-button-outline"} href={"?state="+s+"&board="+Number(board)}><T text={s||"All"}/></a>)}</nav>
   {!tasks.data.length&&<T text="No updates yet."/>}
   <div className={board?"grid gap-4 lg:grid-cols-3":"space-y-4"}>
   {(board?["open","answered","closed"]:["all"]).map(lane=>{
   const rows=tasks.data.slice(0,30).filter(r=>lane==="all"||lane===(["open","answered"].includes(r.state)?r.state:"closed"));
   return <section key={lane} className="min-w-0 space-y-3">{board&&<h2 className="rounded-xl bg-[#eff7f3] p-3"><T text={lane==="closed"?"Other outcomes":lane}/> · {rows.length}</h2>}
   {rows.map(r=>{
     const own=r.sender===a.id,moderate=!own&&r.kind==="public review"&&a.role==="admin";
     return <article key={r.id} className={card}>
       <p className="text-[#0B5C4C]">{own?"Sent":"Received"} · <T text={r.state}/> · {new Date(r.changed_at).toUTCString()}</p>
       <h2 className="text-lg capitalize">{r.kind} · {r.source.slice(0,8)}</h2>
       {r.due&&<p className={r.state==="open"&&r.due<new Date().toISOString().slice(0,10)?"text-red-800":""}><UiCopy value="Due"/> {r.due}</p>}
       <p className="whitespace-pre-wrap">{r.body}</p>
       {!own&&r.kind==="account closure"&&r.body.startsWith("[Delete sign-in confirmed] ")&&<a className="partner-text-link" href="/workspace/care-services"><UiCopy value="Review sign-in removal"/></a>}
       {r.reply&&<p className="bg-emerald-50 p-4 rounded-xl whitespace-pre-wrap">{r.reply}</p>}
       {moderate&&r.state==="open"&&<p><UiCopy value="Publish only after checking consent, anonymity and accuracy. Decline identifying information."/></p>}
       <div className="flex gap-3 flex-wrap">
       {own&&r.state==="answered"&&<TaskForm action="close" id={r.id}/>}
       {own&&["open","answered","published"].includes(r.state)&&<TaskForm action="withdraw" id={r.id}/>}
       {!own&&!moderate&&r.state==="open"&&!r.body.startsWith("[Delete sign-in confirmed] ")&&<TaskForm action="answer" id={r.id}/>}
       {moderate&&r.state==="open"&&<TaskForm action="publish" id={r.id}/>}
       {moderate&&["open","published"].includes(r.state)&&<TaskForm action="decline" id={r.id}/>}
       </div>
     </article>;
   })}
   </section>})}</div>
   {page>0&&<a href={"?state="+state+"&page="+(page-1)+"&board="+Number(board)}><UiCopy value="Previous"/> </a>}
   {tasks.data.length>30&&<a href={"?state="+state+"&page="+(page+1)+"&board="+Number(board)}><UiCopy value="Next"/></a>}
   </div>
 </PortalShell>;
}
