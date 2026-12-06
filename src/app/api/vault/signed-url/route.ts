import { getActor, accessibleCase } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { storagePath, expiresIn = 3600 } = await req.json();

    if (!storagePath) {
      return NextResponse.json(
        { error: "storagePath is required" },
        { status: 400 },
      );
    }

    const { data: doc } = await supabaseAdmin
      .from("case_documents")
      .select("id,case_id,storage_bucket")
      .is("revoked_at", null)
      .eq("storage_path", storagePath)
      .maybeSingle();
    if (!doc)
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    const careCase = await accessibleCase(doc.case_id);
    const actor = await getActor();
    const { assertReportSafe } = await import("@/lib/report-safety");
    await assertReportSafe(doc.storage_bucket || "case-vault", storagePath);
    if (actor)
      await supabaseAdmin.from("document_access_events").insert({
        owner_id: careCase.patient_id,
        actor_id: actor.id,
        document_id: doc.id,
        case_id: doc.case_id,
        action: "case_view",
      });
    const { data, error } = await supabaseAdmin.storage
      .from(doc.storage_bucket || "case-vault")
      .createSignedUrl(storagePath, 60);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ signedUrl: data.signedUrl });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 },
    );
  }
}
