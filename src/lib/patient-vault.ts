import { supabaseAdmin as db } from "./supabase/admin";
import { consultUuid } from "./consultation-policy";
/** Copy explicitly selected files, so deleting a personal original never breaks case records. */
export async function shareVaultDocument(
  ownerId: string,
  id: unknown,
  caseId: unknown,
) {
  if (!consultUuid(id) || !consultUuid(caseId))
    throw Error("Choose a saved report and one of your cases.");
  const [report, own] = await Promise.all([
    db
      .from("patient_vault_documents")
      .select("*")
      .eq("id", id)
      .eq("owner_id", ownerId)
      .maybeSingle(),
    db
      .from("cases")
      .select("id")
      .eq("id", caseId)
      .eq("patient_id", ownerId)
      .maybeSingle(),
  ]);
  if (report.error || own.error)
    throw Error("The saved report could not be checked. Please retry.");
  if (!report.data || !own.data)
    throw Object.assign(Error("Report or case unavailable."), { status: 404 });
  const doc = report.data;
  const { assertReportSafe } = await import("./report-safety");
  await assertReportSafe(doc.storage_bucket, doc.storage_path);
  const existing = await db
    .from("case_documents")
    .select("id,file_name,storage_path,storage_bucket")
    .eq("case_id", caseId)
    .eq("vault_document_id", id)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) return existing.data;
  const path = `cases/${caseId}/vault-${doc.id}-${doc.file_name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const copy = await db.storage
    .from(doc.storage_bucket)
    .copy(doc.storage_path, path, { destinationBucket: "case-vault" });
  if (
    copy.error &&
    !String(copy.error.message).toLowerCase().includes("already exists")
  )
    throw Error("The saved report could not be attached. Please retry.");
  const saved = await db
    .from("case_documents")
    .upsert(
      {
        case_id: caseId,
        uploaded_by: ownerId,
        file_name: doc.file_name,
        storage_path: path,
        storage_bucket: "case-vault",
        doc_category: "medical_report",
        is_medical_sensitive: true,
        vault_document_id: id,
      },
      { onConflict: "case_id,vault_document_id" },
    )
    .select("id,file_name,storage_path,storage_bucket")
    .single();
  if (saved.error)
    throw Error(
      "The report was copied but could not be linked. Retry attaching it.",
    );
  await db.from("document_access_events").insert({
    owner_id: ownerId,
    actor_id: ownerId,
    document_id: saved.data.id,
    case_id: caseId,
    action: "shared_case_copy",
  });
  return saved.data;
}
