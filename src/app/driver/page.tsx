import {DriverTime} from "@/components/driver-ledger";
import {LanguageSelector} from "@/components/language-selector";
import {DriverLedger} from "@/components/driver-ledger";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DispatchControls, type Transfer } from "@/components/dispatch-controls";
import { TranslatedText } from "@/components/translated-text";

export const dynamic = "force-dynamic";

export default async function DriverPage() {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "driver") redirect("/login?next=/driver");
  const ledger = await supabaseAdmin.rpc("mb_dispatch", {actor:actor.id,p:{action:"ledger"}});
  const { data, error } = await supabaseAdmin.rpc("mb_dispatch", {actor:actor.id, p:{action:"list"}});
  const stops:Transfer[]=[...(data||[])].sort((a:Transfer,b:Transfer)=>(a.time?Date.parse(a.time):Infinity)-(b.time?Date.parse(b.time):Infinity));
  return <main className="mx-auto max-w-[1120px] px-5 py-8 text-[#0B1F3A]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-medium tracking-tight"><TranslatedText text="Driver assignments"/></h1>
      <LanguageSelector/>
      <DispatchControls task="" />
    </header>
    {error ? <p role="alert"><TranslatedText text="Catalogue unavailable."/></p> :
      !data?.length ? <p><TranslatedText text="No open transfers"/></p> :
      <div className="grid gap-5 md:grid-cols-2">
        <nav className="flex flex-wrap gap-3 md:col-span-2">{stops.map((s,i)=><a className="editorial-button-outline" key={s.id} href={"#stop-"+s.id}>{i+1} · {s.city} {s.time&&<DriverTime iso={s.time}/>}</a>)}</nav>
        {stops.map((trip:Transfer) => <article id={"stop-"+trip.id} key={trip.id} className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-[#0B5C4C]">{<TranslatedText text={trip.status==="assigned"?"Assigned":trip.status==="delayed"?"Delayed":"En route"}/>}</p>
          <h2 className="my-2 text-xl font-medium">{trip.city} · {<TranslatedText text={trip.type==="airport_pickup"?"Airport pickup":"Hospital transfer"}/>}</h2>
          <p className="text-[#475569]">{trip.vehicle} · {trip.time ? <DriverTime iso={trip.time}/> : <TranslatedText text="Time pending"/>}</p>
          <DispatchControls task={trip.id} trip={trip} />
        </article>)}
      </div>}
    <DriverLedger ledger={ledger.data}/>
  </main>;
}
