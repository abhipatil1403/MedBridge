"use client";

import {RouteStops} from "./care-tools";
import {FeedbackMessage} from "@/components/feedback";
import {tripDate,type Shift} from "./driver-ledger";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/language-context";

export type Transfer = {
  id: string; city: string; time: string | null; type: string; status: string;
  driver: string; vehicle: string; verified: boolean; pending: boolean;
};
const labels = {
  assign: "Assign driver", release: "Remove driver", en_route: "Start transfer",
  delayed: "Report delay", completed: "Complete transfer", pickup: "Send pickup code",
  verify: "Verify pickup", logout: "Sign out",
};

export function DispatchControls({ task, trip, vehicles, shifts=[], slot }: {
  task: string; shifts?:Shift[]; slot?:string; trip?: Transfer; vehicles?: {id:string; label:string}[];
}) {
  const { t,language } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const assign = vehicles && !trip;
  const choices=shifts.filter(s=>s.state==="accepted"&&slot&&Date.parse(s.start)<=Date.parse(slot)&&Date.parse(slot)<Date.parse(s.end));
  if(assign&&!choices.length)return <p className="py-3 text-sm text-[#475569]">{t("No matching shift")}</p>;
  const verify = !vehicles && trip?.status === "en_route" && !trip.verified && trip.pending;
  const button = (action: keyof typeof labels, secondary = false) => (
    <button name="action" value={action} disabled={busy} formNoValidate={secondary}
      className={secondary ? "editorial-button-outline" : "editorial-button"}>{t(labels[action])}</button>
  );
  return <form className="flex flex-wrap items-center gap-3 py-3" onSubmit={async e => {
    e.preventDefault();
    const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value as keyof typeof labels;
    if (!action || busy || !window.confirm(t(labels[action]) + "?")) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setNotice("");
    try {
      const logout = action === "logout";
      const res = await fetch(logout ? "/api/auth/logout" : "/api/driver", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ ...fields, action, task }),
      });
      if (!res.ok) throw Error();
      if (logout) return window.location.replace("/login");
      const saved = (await res.json()).saved;
      setNotice(t(saved ? "Changes saved." : "Invalid or expired pickup code."));
      form.reset();
      router.refresh();
    } catch {
      setNotice(t("Changes were not saved."));
    } finally { setBusy(false); }
  }}>
    {!task ? button("logout", true) : assign ? <>
      <select name="shift" className="editorial-field" required aria-label={t("Driver shifts")}>
        <option value="">{t("Driver shifts")}</option>
        {choices.map(s=><option key={s.id} value={s.id}>{s.name} · {tripDate(s.start,language)} IST</option>)}
      </select>
      <label>{t("Driver fee")} · INR<input required name="amount" type="number" min="0.01" max="999999999.99" step="0.01" className="editorial-field"/></label>
      <select name="vehicle" className="editorial-field" required aria-label={t("Vehicle")}>
        <option value="">{t("Vehicle")}</option>
        {vehicles.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
      {button("assign",true)}
    </> : vehicles ? <>
      <span>{trip?.driver} · {trip?.vehicle}</span>{!trip?.verified&&button("release",true)}
    </> : <>
      {trip?.status !== "en_route" ? button("en_route") : trip.verified ? button("completed") :
        verify ? <>
          <input name="code" pattern="[0-9]{6}" inputMode="numeric" autoComplete="off" required
            className="editorial-field" aria-label={t("Pickup code")} placeholder={t("Pickup code")} />
          {button("verify")}
        </> : button("pickup")}
      {trip?.status !== "delayed" && button("delayed",true)}
    </>}
    {trip&&<RouteStops key={task} id={task} editable={!!vehicles}/>}
    {notice && <FeedbackMessage role="status">{notice}</FeedbackMessage>}
  </form>;
}
