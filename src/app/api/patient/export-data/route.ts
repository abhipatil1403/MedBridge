import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getActor } from "@/lib/workflow";
import { loadPatientExport } from "@/lib/patient-data-export";
import { logAuditEvent } from "@/lib/audit";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const actor = await getActor();
    if (!actor)
      return NextResponse.json(
        { error: "Sign in to download your records." },
        { status: 401 },
      );
    if (actor.role !== "patient")
      return NextResponse.json(
        { error: "This export is available to patient accounts." },
        { status: 403 },
      );
    const data = await loadPatientExport(actor, supabaseAdmin);
    await logAuditEvent({
      actorId: actor.id,
      action: "dpdp_data_exported",
      entityType: "user_profile",
      entityId: actor.id,
      metadata: { cases_count: data.medical_cases.length },
    });
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="medbridge-records-${actor.id.slice(0, 8)}.json"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Your records could not be exported. Please try again." },
      { status: 503 },
    );
  }
}
