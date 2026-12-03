import { requireRole } from "@/lib/workflow";
import { OpsCopilotClient } from "./copilot-client";
import { PortalShell } from "@/components/portal-shell";
import Link from "next/link";
import { FileText } from "lucide-react";

export default async function OpsCopilotPage() {
  await requireRole(["coordinator", "case_manager", "admin"]);
  return (
    <PortalShell
      role="coordinator"
      title="Live Operations Phone Copilot"
      subtitle="Call intake"
      actions={
        <Link
          href="/ops/cases"
          className="bg-gray-100 hover:bg-gray-200 text-slate-800 px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition"
        >
          <FileText strokeWidth={1.35} className="w-4 h-4" />
          <span>View Pipeline Board</span>
        </Link>
      }
    >
      <OpsCopilotClient />
    </PortalShell>
  );
}
