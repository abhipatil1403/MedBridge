import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/audit';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reviewId, action, resolutionNotes, sanitizedText } = body;

    if (!reviewId || !action) {
      return NextResponse.json({ error: 'reviewId and action are required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const actorId = cookieStore.get('medbridge_user_id')?.value || null;

    // 1. Update compliance_reviews
    const { data: updatedReview, error: reviewError } = await supabaseAdmin
      .from('compliance_reviews')
      .update({
        status: action,
        resolution_notes: resolutionNotes || `Resolved as ${action} by compliance reviewer.`,
        reviewer_id: actorId,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .select('*')
      .single();

    if (reviewError) {
      return NextResponse.json({ error: reviewError.message }, { status: 500 });
    }

    // 2. If entity is doctor and reworded/approved, update doctor record
    if (updatedReview.entity_type === 'doctor') {
      const complianceUpdate: Record<string, any> = {
        compliance: action === 'rejected' ? 'flagged' : 'compliant',
      };
      if (sanitizedText) {
        complianceUpdate.summary = sanitizedText;
      }
      await supabaseAdmin
        .from('doctors')
        .update(complianceUpdate)
        .eq('id', updatedReview.entity_id);
    }

    // 3. Log audit event
    await logAuditEvent({
      actorId,
      action: `COMPLIANCE_REVIEW_${action.toUpperCase()}`,
      entityType: 'compliance_reviews',
      entityId: reviewId,
      metadata: {
        action,
        entity_id: updatedReview.entity_id,
        entity_type: updatedReview.entity_type,
        resolution_notes: resolutionNotes || null,
        sanitized_text: sanitizedText || null,
      },
    });

    return NextResponse.json({ success: true, review: updatedReview });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
