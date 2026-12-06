import { NextRequest, NextResponse } from "next/server";
import { getAiActor } from "@/lib/ai-workspace";
import { sameOrigin } from "@/lib/request-security";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const a = await getAiActor(),
      b = await req.json();
    if (
      a.role !== "patient" ||
      typeof b.note !== "string" ||
      b.note.trim().length < 5
    )
      throw Error("Add your reason for revoking this report.");
    const d = await db
      .from("case_documents")
      .select("id,case_id,cases!inner(patient_id)")
      .eq("id", b.id)
      .eq("cases.patient_id", a.id)
      .single();
    if (d.error) throw Error("Report unavailable.");
    const r = await db
      .from("case_documents")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", d.data.id);
    if (r.error) throw Error("Report sharing could not be revoked.");
    await db.from("document_access_events").insert({
      owner_id: a.id,
      actor_id: a.id,
      document_id: d.data.id,
      case_id: d.data.case_id,
      action: "patient_revoked",
    });
    return NextResponse.json({
      message:
        "New report links are blocked. Previously issued links expire within 60 seconds. Downloaded copies cannot be recalled.",
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
