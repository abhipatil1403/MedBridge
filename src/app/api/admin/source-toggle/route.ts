import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["admin"]);
    const body = await req.json();
    const { sourceId, isActive, tosApproved } = body;

    if (!sourceId) {
      return NextResponse.json(
        { error: "sourceId is required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    const updateData: Record<string, any> = {};
    if (typeof isActive === "boolean") updateData.is_active = isActive;
    if (typeof tosApproved === "boolean") updateData.tos_approved = tosApproved;

    const { data: source, error } = await supabaseAdmin
      .from("source_registry")
      .update(updateData)
      .eq("id", sourceId)
      .select("*")
      .single();

    if (error)
      return NextResponse.json({ error: error.message }, { status: 500 });

    await logAuditEvent({
      actorId,
      action: "SOURCE_REGISTRY_UPDATED",
      entityType: "source_registry",
      entityId: sourceId,
      metadata: {
        source_name: source.source_name,
        ...updateData,
      },
    });

    return NextResponse.json({ success: true, source });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
