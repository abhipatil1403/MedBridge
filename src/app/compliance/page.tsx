import { supabaseAdmin } from '@/lib/supabase/admin';
import { ComplianceClient } from './compliance-client';
import { PortalShell } from '@/components/portal-shell';
import { ShieldCheck } from 'lucide-react';

export const revalidate = 0; // Dynamic

export default async function CompliancePage() {
  // Query all pending and resolved compliance reviews
  const { data: reviews } = await supabaseAdmin
    .from('compliance_reviews')
    .select('*')
    .order('created_at', { ascending: false });

  // Query audit logs
  const { data: auditLogs } = await supabaseAdmin
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  // Query outcome statistics for sign-off workbench
  const { data: outcomeStats } = await supabaseAdmin
    .from('outcome_statistics')
    .select('*, hospital:hospitals(name), doctor:doctors(full_name)')
    .limit(20);

  return (
    <PortalShell
      role="compliance_reviewer"
      title="Regulatory Ethics & Compliance Workbench"
      subtitle="Enforcing Indian Medical Council Ethics Regulations 2002 (Clause 6.1). Automated superlative sanitization, clinical outcome statistics verification, and catalog deduplication."
      actions={
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs text-amber-900 font-bold">
          <ShieldCheck className="w-4 h-4 text-amber-700" />
          <span>Clause 6.1 Active</span>
        </div>
      }
    >
      <ComplianceClient
        initialReviews={reviews || []}
        initialAuditLogs={auditLogs || []}
        initialOutcomeStats={outcomeStats || []}
      />
    </PortalShell>
  );
}
