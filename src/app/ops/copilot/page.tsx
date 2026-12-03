import { OpsCopilotClient } from './copilot-client';
import { PortalShell } from '@/components/portal-shell';
import Link from 'next/link';
import { FileText } from 'lucide-react';

export default function OpsCopilotPage() {
  return (
    <PortalShell
      role="coordinator"
      title="Live Operations Phone Copilot"
      subtitle="Synthesize rapid incoming patient phone calls, WhatsApp voice transcripts, or embassy emails into structured clinical briefs with live grounded hospital matches and 1-click pipeline creation."
      actions={
        <Link
          href="/ops/cases"
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
        >
          <FileText className="w-4 h-4" />
          <span>View Pipeline Board</span>
        </Link>
      }
    >
      <OpsCopilotClient />
    </PortalShell>
  );
}
