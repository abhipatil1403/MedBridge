import { accessibleCase } from '@/lib/workflow';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { CaseDetailClient } from './case-detail-client';
import { Case, Quote, CaseMessage, Teleconsultation, QuoteRequest } from '@/types/database';
import { PortalShell } from '@/components/portal-shell';

export const revalidate = 0; // Dynamic

export default async function PatientCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try { await accessibleCase(id); } catch { notFound(); }

  // Query case
  const { data: currentCase } = await supabaseAdmin
    .from('cases')
    .select('*, patient:user_profiles!cases_patient_id_fkey(*), coordinator:user_profiles!cases_assigned_coordinator_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();

  if (!currentCase) {
    notFound();
  }

  // Query quotes for this case
  const { data: quotes } = await supabaseAdmin
    .from('quotes')
    .select('*, hospital:hospitals(*), doctor:doctors(*)')
    .eq('is_verified', true).in('status', ['sent','accepted','declined'])
    .eq('case_id', id)
    .order('created_at', { ascending: false });

  // Query teleconsultations for this case
  const { data: teleconsultations } = await supabaseAdmin
    .from('teleconsultations')
    .select('*, doctor:doctors(*), hospital:hospitals(*)')
    .eq('case_id', id)
    .order('created_at', { ascending: false });

  // Query quote requests for this case
  const { data: quoteRequests } = await supabaseAdmin
    .from('quote_requests')
    .select('*, hospital:hospitals(*), preferred_doctor:doctors(*)')
    .eq('case_id', id)
    .order('created_at', { ascending: false });

  // Query messages for this case
  const { data: messages } = await supabaseAdmin
    .from('case_messages')
    .select('*')
    .eq('case_id', id)
    .order('created_at', { ascending: true });

  // Query logistics tasks for this case
  const { data: tasks } = await supabaseAdmin
    .from('logistics_tasks')
    .select('*')
    .eq('case_id', id)
    .order('scheduled_at', { ascending: true });

  // Query documents for this case
  const { data: documents } = await supabaseAdmin
    .from('case_documents')
    .select('*')
    .eq('case_id', id)
    .order('created_at', { ascending: false });

  return (
    <PortalShell
      role="patient"
      title={`${currentCase.case_number} · ${currentCase.target_specialty} Journey`}
      subtitle={currentCase.preferred_cities?.join(', ') || 'Care journey'}
      caseNumber={currentCase.case_number}
      stage={`Stage: ${currentCase.stage?.replace('_', ' ')}`}
    >
      <CaseDetailClient
        initialCase={currentCase as Case}
        initialQuotes={(quotes || []) as Quote[]}
        initialTeleconsultations={(teleconsultations || []) as Teleconsultation[]}
        initialQuoteRequests={(quoteRequests || []) as QuoteRequest[]}
        initialMessages={(messages || []) as CaseMessage[]}
        initialTasks={tasks || []}
        initialDocuments={documents || []}
      />
    </PortalShell>
  );
}
