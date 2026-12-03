import { supabaseAdmin } from '@/lib/supabase/admin';
import { OpsCasesClient } from './cases-client';
import { Case } from '@/types/database';
import { PortalShell } from '@/components/portal-shell';
import Link from 'next/link';
import { Sparkles, PhoneCall } from 'lucide-react';

export const revalidate = 0; // Dynamic ops pipeline

export default async function OpsCasesPage() {
  const { data: cases } = await supabaseAdmin
    .from('cases')
    .select('*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)')
    .order('created_at', { ascending: false });

  return (
    <PortalShell
      role="coordinator"
      title="International Care Operations Pipeline"
      subtitle="10-stage funnel management, clinical triage copilot, 24-hour SLA watchdog, and ground partner logistics dispatch."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/ops/copilot"
            className="bg-[#2f7b62] hover:bg-[#266450] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Launch Phone Copilot</span>
          </Link>
        </div>
      }
    >
      <OpsCasesClient initialCases={(cases || []) as Case[]} />
    </PortalShell>
  );
}
