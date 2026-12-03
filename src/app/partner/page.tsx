import { supabaseAdmin } from '@/lib/supabase/admin';
import { PartnerClient } from './partner-client';
import { PortalShell } from '@/components/portal-shell';
import { Lock } from 'lucide-react';

export const revalidate = 0; // Dynamic partner portal

export default async function PartnerPortalPage() {
  // Query all logistics tasks
  const { data: tasks } = await supabaseAdmin
    .from('logistics_tasks')
    .select('*')
    .order('scheduled_at', { ascending: true });

  return (
    <PortalShell
      role="local_partner"
      title="Ground Logistics & Concierge Dispatch"
      subtitle="Coordinate airport tarmac pickups, hotel transfers, and certified medical interpreters for arriving international patients across Delhi NCR and Mumbai."
      actions={
        <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl text-xs text-purple-900 font-bold">
          <Lock className="w-4 h-4 text-purple-700" />
          <span>DPDP Privacy Shield Active</span>
        </div>
      }
    >
      <PartnerClient initialTasks={tasks || []} />
    </PortalShell>
  );
}
