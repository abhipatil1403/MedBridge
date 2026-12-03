import { supabaseAdmin } from '@/lib/supabase/admin';

export interface AuditEventParams {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, any>;
}

export async function logAuditEvent({
  actorId = null,
  action,
  entityType,
  entityId,
  metadata = {},
}: AuditEventParams) {
  try {
    const { data, error } = await supabaseAdmin.from('audit_logs').insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
      created_at: new Date().toISOString(),
    }).select().single();

    if (error) {
      console.warn('Audit log insert warning:', error.message);
    }
    return data;
  } catch (err: any) {
    console.warn('Failed to record audit log:', err.message);
    return null;
  }
}
