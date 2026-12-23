import {OperationsInsights} from "./operations-insights";
import {LiveReview} from "./care-preview";
import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import { formatZonedTime } from "@/lib/geography";
import { ActionArrow } from "./action-arrow";
import { Building2, ClipboardCheck, ShieldCheck, Plane, Users, Handshake } from "@/components/ui-icons";
export function AdminOverview({ data }: { data: any }) {
  const cards = [
    ["Hospital replies pending", data.pendingRequests, "/admin/providers", Building2],
    ["Quotes to verify", data.draftQuotes, "/admin/operations", ClipboardCheck],
    ["Reviews awaiting decision", data.pendingReviews, "/admin/reviews", ShieldCheck],
    ["Travel tasks unassigned", data.unassignedTasks, "/admin/transport", Plane],
    ["Active hospital accounts", data.providerAccounts, "/admin/accounts", Users],
    ["Active ground partners", data.partnerAccounts, "/admin/accounts", Handshake],
  ] as const;
  return (
    <div className="space-y-8">
      <LiveReview/><OperationsInsights/>
      <details className="rounded-2xl border p-5"><summary className="cursor-pointer"><UiCopy value="Workload by queue"/></summary>
      {cards.slice(0,4).sort((a,b)=>Number(b[1])-Number(a[1])).map(([title,count,href])=><Link key={href} href={href} className="block mt-4 hover:underline"><UiCopy value={title}/> · {count}<span className="block rounded-full bg-[#eff7f3]"><span className="block rounded-full bg-[#0B5C4C] h-2" style={{width:100*Number(count)/Math.max(1,...cards.slice(0,4).map(x=>Number(x[1])))+"%"}}/></span></Link>)}</details>
      <section>
        <h2 className="text-xl font-medium mb-5"><UiCopy value="Across your care network"/></h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map(([label, count, href, Icon], index) => (
            <Link
              key={label}
              href={href}
              data-kind={index < 4 && count > 0 ? "attention" : "network"}
              className="portal-metric-link rounded-xl border border-slate-200 p-5 hover:border-[#9cbcaf]"
            >
              <Icon size={20} strokeWidth={1.4} className="portal-metric-icon" aria-hidden="true" />
              <p className="text-sm text-slate-500">{label}</p>
              <strong className="block mt-3 text-3xl font-medium">
                {count}
              </strong>
              <span className="block text-sm text-[#0B5C4C] mt-4">
                {index < 4 ? "Open queue" : "View accounts"}
                <ActionArrow external />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-medium"><UiCopy value="Recent care cases"/></h2>
          <Link href="/admin/operations" className="text-sm text-[#0B5C4C]">
            <UiCopy value="All cases"/>
          </Link>
        </div>
        <div className="divide-y divide-slate-100 border-y border-slate-200">
          {data.cases.length ? (
            data.cases.map((c: any) => (
              <Link
                key={c.id}
                href={`/admin/operations/${c.id}`}
                className="flex flex-wrap justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-medium">
                    {c.patient?.full_name || c.case_number}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">{c.case_number}</p>
                </div>
                <span className="text-sm text-[#0B5C4C]">
                  {c.stage.replace(/^\d+_/, "").replaceAll("_", " ")}
                </span>
              </Link>
            ))
          ) : (
            <p className="py-6 text-slate-500"><UiCopy value="No care cases yet."/></p>
          )}
        </div>
      </section>
      <section>
        <h2 className="text-xl font-medium mb-4"><UiCopy value="Recent appointments"/></h2>
        <div className="divide-y divide-slate-100 border-y border-slate-200">
          {data.appointments.length ? (
            data.appointments.map((a: any) => (
              <Link
                key={a.id}
                href={`/admin/tools/appointments/${a.id}`}
                className="flex flex-wrap justify-between gap-4 py-4"
              >
                <div>
                  <p className="font-medium">
                    {a.doctor?.full_name || "Specialist not assigned"}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    {a.patient_subject_name ||
                      a.patient?.full_name ||
                      "Patient"}{" "}
                    ·{" "}
                    {a.starts_at || a.confirmed_slot
                      ? formatZonedTime(
                          a.starts_at || a.confirmed_slot,
                          data.timezone || "UTC",
                        )
                      : "Time to be confirmed"}
                  </p>
                </div>
                <span className="text-sm text-[#0B5C4C]">{a.status}</span>
              </Link>
            ))
          ) : (
            <p className="py-6 text-slate-500"><UiCopy value="No appointments yet."/></p>
          )}
        </div>
      </section>
    </div>
  );
}
