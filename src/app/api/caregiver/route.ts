import { NextRequest, NextResponse } from "next/server";
import { getAiActor } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function GET(req: NextRequest) {
  try {
    const a = await getAiActor(),
      id = req.nextUrl.searchParams.get("grant");
    const g = await db
      .from("caregiver_grants")
      .select("*")
      .eq("id", id)
      .eq("caregiver_id", a.id)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .single();
    if (g.error)
      return NextResponse.json(
        { error: "This access has expired or was revoked." },
        { status: 404 },
      );
    const c = await db
      .from("cases")
      .select("id,case_number,stage,target_specialty")
      .eq("id", g.data.case_id)
      .single();
    if (c.error) throw Error("Case unavailable.");
    const tasks = await db
      .from("workspace_items")
      .select("id,title,status,due_at")
      .eq("case_id", c.data.id)
      .in("kind", ["task", "aftercare", "opinion"]);
    let documents: any[] = [];
    if (g.data.scope === "reports") {
      const r = await db
        .from("case_documents")
        .select("id,file_name")
        .eq("case_id", c.data.id)
        .is("revoked_at", null);
      if (r.error) throw Error("Reports unavailable.");
      documents = r.data;
      const doc = req.nextUrl.searchParams.get("document");
      if (doc) {
        if (!documents.some((d) => d.id === doc))
          throw Error("Report unavailable.");
        const r = await db
          .from("case_documents")
          .select("storage_path,storage_bucket")
          .eq("id", doc)
          .single();
        if (r.error) throw Error("Report unavailable.");
        const { assertReportSafe } = await import("@/lib/report-safety");
        await assertReportSafe(
          r.data.storage_bucket || "case-vault",
          r.data.storage_path,
        );
        const u = await db.storage
          .from(r.data.storage_bucket || "case-vault")
          .createSignedUrl(r.data.storage_path, 60);
        if (u.error) throw Error("Report unavailable.");
        await db.from("document_access_events").insert({
          owner_id: g.data.patient_id,
          actor_id: a.id,
          document_id: doc,
          case_id: c.data.id,
          action: "caregiver_view",
        });
        return NextResponse.redirect(u.data.signedUrl, {
          headers: { "Cache-Control": "no-store" },
        });
      }
    }
    return NextResponse.json(
      { case: c.data, tasks: tasks.data || [], documents },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Access unavailable." },
      { status: 400 },
    );
  }
}
