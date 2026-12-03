import { requireRole } from '@/lib/workflow';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { createNotification } from '@/lib/notifications';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const actor=await requireRole(['local_partner','admin']);
    const body = await req.json();
    const { taskId, status } = body;

    if (!taskId || !status) {
      return NextResponse.json({ error: 'taskId and status are required' }, { status: 400 });
    }

    if (!['assigned', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return NextResponse.json({ error: 'Invalid logistics task status' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    const {data:existing}=await supabaseAdmin.from('logistics_tasks').select('partner_id,status').eq('id',taskId).single();
    if(!existing || (actor.role!=='admin' && existing.partner_id!==actor.id)) throw new Error('Unauthorized task');
    const next:Record<string,string[]>={assigned:['in_progress','cancelled'],in_progress:['completed','cancelled'],completed:[],cancelled:[]};
    if(existing.status!==status && !next[existing.status]?.includes(status))throw new Error('Invalid status transition');
    const { data: updatedTask, error: taskError } = await supabaseAdmin
      .from('logistics_tasks')
      .update({ status })
      .eq('id', taskId)
      .select('*')
      .single();

    if (taskError) {
      return NextResponse.json({ error: taskError.message }, { status: 500 });
    }

    await logAuditEvent({
      actorId,
      action: 'logistics_updated',
      entityType: 'logistics_tasks',
      entityId: taskId,
      metadata: {
        task_type: updatedTask.task_type,
        new_status: status,
        patient_display_name: updatedTask.patient_display_name,
      },
    });

    // Notify Patient & Coordinator about Ground Logistics status update
    if (updatedTask.case_id) {
      const { data: c } = await supabaseAdmin
        .from('cases')
        .select('patient_id, assigned_coordinator_id')
        .eq('id', updatedTask.case_id)
        .maybeSingle();

      const taskLabel = updatedTask.task_type.replace('_', ' ');
      const statusLabel = status.replace('_', ' ');

      if (c?.patient_id) {
        await createNotification({
          userId: c.patient_id,
          title: `Ground Mobility: ${taskLabel}`,
          body: `Your ${taskLabel} service is now ${statusLabel}. Ground partner Delhi Mobility has logged your route.`,
          linkUrl: `/patient/cases/${updatedTask.case_id}`,
        });
      }

      if (c?.assigned_coordinator_id) {
        await createNotification({
          userId: c.assigned_coordinator_id,
          title: `Ground Task ${statusLabel.toUpperCase()}: ${taskLabel}`,
          body: `Partner updated task for patient ${updatedTask.patient_display_name} to ${statusLabel}.`,
          linkUrl: `/ops/cases/${updatedTask.case_id}`,
        });
      }
    }

    return NextResponse.json({ success: true, task: updatedTask });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
