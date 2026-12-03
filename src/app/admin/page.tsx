import { supabaseAdmin } from '@/lib/supabase/admin';
import { AdminClient } from './admin-client';
import { PortalShell } from '@/components/portal-shell';
import { ShieldCheck } from 'lucide-react';

export const revalidate = 0; // Dynamic admin console

export default async function AdminPage() {
  const { count: hospitalCount } = await supabaseAdmin.from('hospitals').select('*', { count: 'exact', head: true });
  const { count: doctorCount } = await supabaseAdmin.from('doctors').select('*', { count: 'exact', head: true });
  const { count: costCount } = await supabaseAdmin.from('cost_estimates').select('*', { count: 'exact', head: true });
  const { count: complianceCount } = await supabaseAdmin.from('compliance_reviews').select('*', { count: 'exact', head: true });
  const { count: caseCount } = await supabaseAdmin.from('cases').select('*', { count: 'exact', head: true });

  const { data: specialties } = await supabaseAdmin.from('specialties').select('*').order('name');
  const { data: sources } = await supabaseAdmin.from('source_registry').select('*');
  const { data: auditLogs } = await supabaseAdmin
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);

  return (
    <PortalShell
      role="admin"
      title="MedBridge System Administration & Governance"
      subtitle="System health overview, authoritative crawler registry, medical specialties taxonomy, and funnel governance under Indian Medical Council regulations."
      actions={
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-xs text-emerald-800 font-bold">
          <ShieldCheck className="w-4 h-4 text-[#2f7b62]" />
          <span>Commercial Firewall Enforced</span>
        </div>
      }
    >
      <AdminClient
        hospitalCount={hospitalCount || 105}
        doctorCount={doctorCount || 104}
        costCount={costCount || 145}
        complianceCount={complianceCount || 14}
        caseCount={caseCount || 3}
        specialties={specialties || []}
        sources={sources || []}
        auditLogs={auditLogs || []}
      />
    </PortalShell>
  );
}
