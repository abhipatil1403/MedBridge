import Link from "@/components/workspace-link";
import { formatZonedTime } from "@/lib/geography";
export function AdminOverview({ data }: { data: any }) {
  const cards = [
    ["Hospital replies pending", data.pendingRequests, "/admin/providers"],
    ["Quotes to verify", data.draftQuotes, "/admin/operations"],
    ["Reviews awaiting decision", data.pendingReviews, "/admin/reviews"],
    ["Travel tasks unassigned", data.unassignedTasks, "/admin/transport"],
    ["Active hospital accounts", data.providerAccounts, "/admin/accounts"],
    ["Active ground partners", data.partnerAccounts, "/admin/accounts"],
  ] as const;
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-medium mb-5">Across your care network</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cards.map(([label, count, href]) => (
            <Link
              key={label}
              href={href}
              className="rounded-xl border border-slate-200 p-5 hover:border-[#9cbcaf]"
            >
              <p className="text-sm text-slate-500">{label}</p>
              <strong className="block mt-3 text-3xl font-medium">
                {count}
              </strong>
              <span className="block text-sm text-[#0B5C4C] mt-4">
                Open queue
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-medium">Recent care cases</h2>
          <Link href="/admin/operations" className="text-sm text-[#0B5C4C]">
            All cases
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
            <p className="py-6 text-slate-500">No care cases yet.</p>
          )}
        </div>
      </section>
      <section>
        <h2 className="text-xl font-medium mb-4">Recent appointments</h2>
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
            <p className="py-6 text-slate-500">No appointments yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
