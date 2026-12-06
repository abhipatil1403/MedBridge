import { NextRequest, NextResponse } from "next/server";
import { getAiActor } from "@/lib/ai-workspace";
import { sameOrigin } from "@/lib/request-security";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const a = await getAiActor(),
      b = await req.json();
    if (
      !["admin", "compliance_reviewer"].includes(a.role) ||
      b.confirm !== "DELETE PERSONAL VAULT" ||
      typeof b.note !== "string" ||
      b.note.trim().length < 10
    )
      throw Error(
        "Reviewer access, an explanatory note and exact confirmation are required.",
      );
    const lease = crypto.randomUUID();
    const claim = await db.rpc("mb_privacy_claim", {
      p_actor: a.id,
      p_id: b.id,
      p_version: b.version,
      p_lease: lease,
    });
    if (claim.error) throw Error(claim.error.message);
    const item = claim.data;
    // Persist each deletion: failures are visible and retries only process remaining objects.
    const docs = await db
      .from("patient_vault_documents")
      .select("id,storage_path,storage_bucket")
      .eq("owner_id", item.owner_id)
      .limit(1000);
    if (docs.error) throw Error("Vault records could not be loaded.");
    if (docs.data.length === 1000)
      throw Error(
        "This large vault needs a supervised paginated deletion; no completion has been recorded.",
      );
    let deleted = 0;
    for (const d of docs.data) {
      const r = await db.storage
        .from(d.storage_bucket)
        .remove([d.storage_path]);
      if (r.error)
        throw Error(
          "A file could not be removed. Retry after the lease expires; this request remains open.",
        );
      const q = await db
        .from("patient_vault_documents")
        .delete()
        .eq("id", d.id)
        .eq("owner_id", item.owner_id);
      if (q.error) throw Error("File metadata removal needs retry.");
      deleted++;
    }
    const finished = await db.rpc("mb_privacy_finish", {
      p_actor: a.id,
      p_id: b.id,
      p_lease: lease,
      p_note: b.note,
      p_count: deleted,
    });
    if (finished.error) throw Error(finished.error.message);
    return NextResponse.json({
      message:
        "Personal vault deletion completed and recorded. Case copies, clinical/payment records and backup retention are separately reviewed; this action does not claim they were erased.",
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
