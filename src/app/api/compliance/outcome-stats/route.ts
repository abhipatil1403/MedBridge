import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["compliance_reviewer", "admin"]);
    const body = await req.json();
    const { statId, isApproved } = body;

    if (!statId || typeof isApproved !== "boolean") {
      return NextResponse.json(
        { error: "statId and isApproved (boolean) are required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    const { data: updatedStat, error: statError } = await supabaseAdmin
      .from("outcome_statistics")
      .update({
        is_approved: isApproved,
        approved_by: isApproved ? actorId : null,
        approved_at: isApproved ? new Date().toISOString() : null,
      })
      .eq("id", statId)
      .select("*, hospital:hospitals(name), doctor:doctors(full_name)")
      .single();

    if (statError) {
      return NextResponse.json({ error: statError.message }, { status: 500 });
    }

    await logAuditEvent({
      actorId,
      action: isApproved ? "OUTCOME_STAT_APPROVED" : "OUTCOME_STAT_REVOKED",
      entityType: "outcome_statistics",
      entityId: statId,
      metadata: {
        metric_label: updatedStat.metric_label,
        reported_value: updatedStat.reported_value,
        is_approved: isApproved,
      },
    });

    return NextResponse.json({ success: true, stat: updatedStat });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
