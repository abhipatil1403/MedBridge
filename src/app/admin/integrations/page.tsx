import Link from "@/components/workspace-link";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { PortalShell } from "@/components/portal-shell";
import { PrintReport } from "@/components/operation-form";
import {
  evaluateIntegrations,
  summarizeIntegrations,
  type IntegrationStatus,
} from "@/lib/integration-registry";

export const dynamic = "force-dynamic";

const statusMeta: Record<IntegrationStatus, { label: string; tone: string }> = {
  configured: {
    label: "Configured",
    tone: "border-[#0B5C4C]/30 bg-[#eff7f3] text-[#0B5C4C]",
  },
  not_configured: {
    label: "Optional / not configured",
    tone: "border-slate-300 bg-[#FAFAF9] text-[#475569]",
  },
  requires_paid_contract: {
    label: "Requires paid service",
    tone: "border-amber-300 bg-amber-50 text-amber-900",
  },
  requires_external_access: {
    label: "Requires institutional access",
    tone: "border-[#0B1F3A]/30 bg-slate-50 text-[#0B1F3A]",
  },
};

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "admin") {
    redirect("/login?next=/admin/integrations");
  }
  const params = await searchParams;
  const filter = params.filter || "all";
  const all = evaluateIntegrations();
  const counts = summarizeIntegrations(all);
  const visible =
    filter === "configured"
      ? all.filter((i) => i.status === "configured")
      : filter === "not_configured"
        ? all.filter((i) => i.status === "not_configured")
        : filter === "paid"
          ? all.filter((i) => i.category === "paid_commercial")
          : filter === "external"
            ? all.filter((i) => i.category === "external_access")
            : all;

  const filters: [string, string][] = [
    ["all", `All (${counts.total})`],
    ["configured", `Configured (${counts.configured})`],
    ["not_configured", `Not configured (${counts.notConfigured})`],
    ["paid", `Paid services (${counts.paidRequired})`],
    ["external", `External access (${counts.externalRequired})`],
  ];

  return (
    <PortalShell role="admin" title="External integrations & readiness">
      <div className="space-y-5 text-sm">
        <section className="rounded-2xl border border-slate-200 bg-[#eff7f3] p-5 space-y-2">
          <h2 className="text-lg font-medium text-[#0B1F3A]">
            Honest third-party boundary &amp; adapter readiness
          </h2>
          <p className="text-[#475569]">
            MedBridge never simulates successful airline tickets, bank payouts, insurer approvals, government visas, or signed prescriptions. Every row below checks safe server-side environment presence (no secret values are exposed), links the live free workflow currently operating in MedBridge, and documents the exact commercial or institutional requirement needed to activate the third-party integration.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Configured adapters", counts.configured],
            ["Optional / pending setup", counts.notConfigured],
            ["Require paid contract", counts.paidRequired],
            ["Require external access", counts.externalRequired],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-slate-200 bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#475569]">{label}</p>
              <p className="mt-1 text-2xl font-medium text-[#0B1F3A]">{value}</p>
            </div>
          ))}
        </section>

        <nav className="flex flex-wrap items-center gap-2 print:hidden" aria-label="Integration filter">
          {filters.map(([key, label]) => (
            <Link
              key={key}
              href={key === "all" ? "/admin/integrations" : `/admin/integrations?filter=${key}`}
              className={`rounded-full border px-4 py-1.5 text-xs ${
                filter === key
                  ? "border-[#0B5C4C] bg-[#0B5C4C] text-white font-medium"
                  : "border-slate-200 bg-white text-[#475569] hover:border-[#0B5C4C]"
              }`}
            >
              {label}
            </Link>
          ))}
          <div className="ml-auto">
            <PrintReport />
          </div>
        </nav>

        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((item) => {
            const meta = statusMeta[item.status];
            return (
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-medium text-[#0B1F3A]">{item.name}</h3>
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.tone}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[#475569]">
                  <p>
                    <strong className="text-[#0B1F3A]">Live free fallback:</strong>{" "}
                    {item.freeFallback} —{" "}
                    <Link href={item.freeFallbackHref} className="partner-text-link">
                      Open
                    </Link>
                  </p>
                  <p>
                    <strong className="text-[#0B1F3A]">Requirement to activate:</strong>{" "}
                    {item.commercialRequirement}
                  </p>
                  <p>
                    <strong className="text-[#0B1F3A]">Boundary:</strong>{" "}
                    {item.boundaryNote}
                  </p>
                  {item.repoEndpoint && (
                    <p>
                      <strong className="text-[#0B1F3A]">Adapter endpoint:</strong>{" "}
                      <code className="rounded bg-slate-100 px-1.5 py-0.5">{item.repoEndpoint}</code>
                    </p>
                  )}
                  {!!item.envVars.length && (
                    <p>
                      <strong className="text-[#0B1F3A]">Required env vars:</strong>{" "}
                      {item.envVars.map((v) => {
                        const missing = item.missingEnvVars.includes(v);
                        return (
                          <code
                            key={v}
                            className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] ${
                              missing ? "bg-amber-50 text-amber-900 border border-amber-200" : "bg-[#eff7f3] text-[#0B5C4C] border border-[#0B5C4C]/20"
                            }`}
                          >
                            {v}
                          </code>
                        );
                      })}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </PortalShell>
  );
}
