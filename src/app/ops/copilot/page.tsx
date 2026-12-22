import {UiCopy} from "@/components/ui-copy";
import { requireRole } from "@/lib/workflow";
import { OpsCopilotClient } from "./copilot-client";
import { PortalShell } from "@/components/portal-shell";
import Link from "@/components/workspace-link";
import { FileText } from "@/components/ui-icons";

export default async function OpsCopilotPage() {
  await requireRole(["coordinator", "case_manager", "admin"]);
  return (
    <PortalShell
      role="coordinator"
      title="Call intake"
      subtitle="Call intake"
      actions={
        <Link
          href="/ops/cases"
          className="bg-gray-100 hover:bg-gray-200 text-slate-800 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
        >
          <FileText strokeWidth={1.35} className="w-4 h-4" />
          <span><UiCopy value="View cases"/></span>
        </Link>
      }
    >
      <OpsCopilotClient />
    </PortalShell>
  );
}
