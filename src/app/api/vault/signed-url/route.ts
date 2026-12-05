import { accessibleCase } from "@/lib/workflow";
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
      .select("case_id,storage_bucket")
      .eq("storage_path", storagePath)
      .maybeSingle();
    if (!doc)
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    await accessibleCase(doc.case_id);
    const { data, error } = await supabaseAdmin.storage
      .from(doc.storage_bucket || "case-vault")
      .createSignedUrl(
        storagePath,
        Math.min(3600, Math.max(60, Number(expiresIn) || 3600)),
      );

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
