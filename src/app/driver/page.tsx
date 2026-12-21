import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DispatchControls, type Transfer } from "@/components/dispatch-controls";
import { TranslatedText } from "@/components/translated-text";

export const dynamic = "force-dynamic";

export default async function DriverPage() {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "driver") redirect("/login?next=/driver");
  const { data, error } = await supabaseAdmin.rpc("mb_dispatch", {actor:actor.id, p:{action:"list"}});
  return <main className="mx-auto max-w-[1120px] px-5 py-8 text-[#0B1F3A]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-medium tracking-tight"><TranslatedText text="Driver assignments"/></h1>
      <DispatchControls task="" />
    </header>
    {error ? <p role="alert">Unable to load transfers. Refresh to retry.</p> :
      !data?.length ? <p>No open transfers assigned to your account.</p> :
      <div className="grid gap-5 md:grid-cols-2">
        {data.map((trip:Transfer) => <article key={trip.id} className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-[#0B5C4C]">{trip.status.replaceAll("_"," ")}</p>
          <h2 className="my-2 text-xl font-medium">{trip.city} · {trip.type.replaceAll("_"," ")}</h2>
          <p className="text-[#475569]">{trip.vehicle} · {trip.time ? new Date(trip.time).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}) + " IST" : "Time pending"}</p>
          <DispatchControls task={trip.id} trip={trip} />
        </article>)}
      </div>}
  </main>;
}
