import {UiCopy} from "@/components/ui-copy";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getActor } from "@/lib/workflow";
import { ROLE_HOMES } from "@/lib/auth-navigation";
import { agentContextTarget } from "@/lib/agent-context";
import { supabaseAdmin } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";

export default async function AgentContextPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const type = typeof query.type === "string" ? query.type : "";
  const id = typeof query.id === "string" ? query.id : "";
  const next = "/agent-context?" + new URLSearchParams({ type, id });
  const actor = await getActor();
  if (!actor?.is_active) redirect("/login?next=" + encodeURIComponent(next));
  let message =
    "Agent findings open in an administrator's portal account. Your sign-in here is separate from the agent dashboard.";
  let title = "Open this with your administrator account";
  if (actor.role === "admin") {
    const target = agentContextTarget(type, id);
    if (target) {
      const { data, error } = await supabaseAdmin
        .from(target.table)
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (data && !error) redirect(target.href);
      title = error
        ? "The record could not be checked"
        : "This record is no longer available";
      message = error
        ? "The data service is temporarily unavailable. Try opening the finding again shortly."
        : "The original record may have been removed. Return to the agent dashboard to review or resolve the old finding. No action has been taken on this record.";
    } else {
      title = "This finding has no valid portal destination";
      message = "Return to the agent dashboard and refresh the findings list.";
    }
  }
  return (
    <section className="editorial-container py-16">
      <div className="max-w-2xl rounded-2xl border border-[#dce6df] bg-[#f6f9f7] p-7 sm:p-10">
        <p className="editorial-eyebrow"><UiCopy value="Agent operations"/></p>
        <h1 className="mt-4 text-2xl font-medium tracking-tight">{title}</h1>
        <p className="mt-5 text-sm leading-7 text-slate-600">{message}</p>
        {actor.role !== "admin" && (
          <p className="mt-4 text-sm text-slate-500">
            <UiCopy value="Signed in on this portal as"/> {actor.full_name} (
            {actor.role.replaceAll("_", " ")}).
          </p>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            className="editorial-button"
            href={ROLE_HOMES[actor.role] || "/profile"}
          >
            <UiCopy value="Open my dashboard"/>
          </Link>
          {actor.role !== "admin" && (
            <Link
              className="editorial-button-secondary"
              href={"/login?next=" + encodeURIComponent(next)}
            >
              <UiCopy value="Sign in as administrator"/>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
