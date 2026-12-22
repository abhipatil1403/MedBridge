import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { PortalShell } from "@/components/portal-shell";
export default async function Page() {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "admin")
    redirect("/login?next=/admin/agents");
  let url: string | null = null;
  try {
    const configured = new URL(process.env.AGENTOPS_DASHBOARD_URL || "");
    if (configured.protocol === "https:") url = configured.href;
  } catch {}
  return (
    <PortalShell role="admin" title="Agent operations">
      <div className="max-w-3xl space-y-6 rounded-2xl border border-[#dce6df] bg-white p-7">
        <p className="editorial-eyebrow"><UiCopy value="Independent operations workspace"/></p>
        <h2 className="text-2xl font-medium tracking-tight">
          <UiCopy value="The work behind a connected care journey."/>
        </h2>
        <p className="text-sm leading-7 text-slate-500">
          <UiCopy value="Research, payment monitoring, enquiry follow-up, partner operations, outreach and content run in a separate dashboard and background worker. Each proposed message or publication requires review."/>
        </p>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-button"
          >
            <UiCopy value="Open agent operations"/> <ActionArrow external />
          </a>
        ) : (
          <p className="rounded-xl bg-[#f5f8f6] p-4 text-sm leading-7 text-slate-600">
            <UiCopy value="The independent dashboard is not connected yet. Its Docker deployment can be configured separately from this portal."/>
          </p>
        )}
        <p className="text-xs leading-6 text-slate-500">
          <UiCopy value="Administrator access is checked again in the operations workspace. Payment agents do not collect, capture, refund or transfer money."/>
        </p>
      </div>
    </PortalShell>
  );
}
