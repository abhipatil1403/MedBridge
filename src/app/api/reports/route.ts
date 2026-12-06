import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { validateReport } from "@/lib/upload-policy";
import { signUploadTicket, readUploadTicket } from "@/lib/upload-ticket";
import { consultUuid } from "@/lib/consultation-policy";
import { shareVaultDocument } from "@/lib/patient-vault";
export const maxDuration = 60;
async function owner() {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "patient")
    throw Object.assign(
      Error(
        "Sign in with your patient account to use your private report vault.",
      ),
      { status: 401 },
    );
  return actor;
}
function failure(e: unknown) {
  return NextResponse.json(
    {
      error: e instanceof Error ? e.message : "The report could not be saved.",
    },
    { status: Number((e as any)?.status) || 400 },
  );
}
const clean = (v: unknown, max: number, fallback = "") =>
  typeof v === "string" ? v.trim().slice(0, max) || fallback : fallback;
function metadata(b: any, name: string) {
  return {
    label: clean(b.label, 160, name),
    group_name: clean(b.group, 100, "My reports"),
    description: clean(b.description, 1000),
    tags: Array.isArray(b.tags)
      ? b.tags
          .filter((s: unknown) => typeof s === "string")
          .slice(0, 12)
          .map((s: string) => s.trim().slice(0, 40))
          .filter(Boolean)
      : [],
  };
}
export async function GET(req: NextRequest) {
  try {
    const actor = await owner();
    const id = req.nextUrl.searchParams.get("id");
    if (id) {
      if (!consultUuid(id)) throw Error("Report unavailable.");
      const r = await db
        .from("patient_vault_documents")
        .select("storage_path,storage_bucket")
        .eq("id", id)
        .eq("owner_id", actor.id)
        .maybeSingle();
      if (r.error || !r.data)
        throw Object.assign(Error("Report unavailable."), { status: 404 });
      const { assertReportSafe } = await import("@/lib/report-safety");
      await assertReportSafe(r.data.storage_bucket, r.data.storage_path);
      await db.from("document_access_events").insert({
        owner_id: actor.id,
        actor_id: actor.id,
        document_id: id,
        action: "vault_view",
      });
      const signed = await db.storage
        .from(r.data.storage_bucket)
        .createSignedUrl(r.data.storage_path, 60);
      if (signed.error || !signed.data)
        throw Error("The report could not be opened.");
      const response = NextResponse.redirect(signed.data.signedUrl);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    const r = await db
      .from("patient_vault_documents")
      .select(
        "id,file_name,label,group_name,tags,description,file_size,created_at",
      )
      .eq("owner_id", actor.id)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (r.error) throw Error("Your report vault could not be loaded.");
    return NextResponse.json(
      { documents: r.data },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const actor = await owner(),
      b = await req.json();
    if (b.action === "prepare") {
      validateReport({ name: b.name, size: b.size });
      const path = `personal-vault/${actor.id}/${crypto.randomUUID()}-${b.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const upload = await db.storage
        .from("case-documents")
        .createSignedUploadUrl(path);
      if (upload.error) throw Error("Upload could not be prepared.");
      return NextResponse.json({
        path,
        token: upload.data.token,
        receipt: signUploadTicket({
          caseId: actor.id,
          path,
          name: b.name,
          size: b.size,
          category: "personal_vault",
          expires: Date.now() + 3600000,
        }),
      });
    }
    if (b.action === "finalize") {
      const t = readUploadTicket(b.receipt);
      if (
        t.caseId !== actor.id ||
        t.category !== "personal_vault" ||
        !t.path.startsWith(`personal-vault/${actor.id}/`)
      )
        throw Error("This upload belongs to a different account.");
      validateReport({ name: t.name, size: t.size });
      const existing = await db
        .from("patient_vault_documents")
        .select("id")
        .eq("owner_id", actor.id)
        .eq("storage_path", t.path)
        .maybeSingle();
      if (existing.error) throw existing.error;
      if (existing.data) return NextResponse.json({ document: existing.data });
      const info = await db.storage.from("case-documents").info(t.path);
      if (info.error || info.data?.size !== t.size)
        throw Error("The uploaded file could not be verified.");
      const { scanReport } = await import("@/lib/report-safety");
      await scanReport("case-documents", t.path, t.name);
      const saved = await db
        .from("patient_vault_documents")
        .insert({
          owner_id: actor.id,
          file_name: t.name,
          file_size: t.size,
          storage_path: t.path,
          ...metadata(b, t.name),
        })
        .select("id")
        .single();
      if (saved.error)
        throw Error("Report details could not be saved. Please retry.");
      return NextResponse.json({ document: saved.data });
    }
    if (b.action === "save-case") {
      if (!consultUuid(b.documentId)) throw Error("Choose a case report.");
      const source = await db
        .from("case_documents")
        .select("id,case_id,file_name,storage_path,storage_bucket")
        .eq("id", b.documentId)
        .single();
      if (source.error) throw Error("Report unavailable.");
      const own = await db
        .from("cases")
        .select("id")
        .eq("id", source.data.case_id)
        .eq("patient_id", actor.id)
        .maybeSingle();
      if (own.error || !own.data)
        throw Object.assign(Error("Report unavailable."), { status: 404 });
      const path = `personal-vault/${actor.id}/${crypto.randomUUID()}-${source.data.file_name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const copy = await db.storage
        .from(source.data.storage_bucket || "case-vault")
        .copy(source.data.storage_path, path, {
          destinationBucket: "case-documents",
        });
      if (copy.error)
        throw Error("The report could not be copied to your vault.");
      const info = await db.storage.from("case-documents").info(path);
      if (info.error) throw Error("The copied report could not be verified.");
      const saved = await db
        .from("patient_vault_documents")
        .insert({
          owner_id: actor.id,
          file_name: source.data.file_name,
          file_size: info.data.size,
          storage_path: path,
          ...metadata(b, source.data.file_name),
        })
        .select("id")
        .single();
      if (saved.error) {
        await db.storage.from("case-documents").remove([path]);
        throw Error("Report could not be saved to your vault.");
      }
      return NextResponse.json({ document: saved.data });
    }
    if (!consultUuid(b.id)) throw Error("Choose a saved report.");
    const r = await db
      .from("patient_vault_documents")
      .select("*")
      .eq("id", b.id)
      .eq("owner_id", actor.id)
      .maybeSingle();
    if (r.error || !r.data)
      throw Object.assign(Error("Report unavailable."), { status: 404 });
    const doc = r.data;
    if (b.action === "rename") {
      const saved = await db
        .from("patient_vault_documents")
        .update(metadata(b, doc.file_name))
        .eq("id", doc.id)
        .eq("owner_id", actor.id);
      if (saved.error) throw Error("Report details could not be updated.");
      return NextResponse.json({ saved: true });
    }
    if (b.action === "delete") {
      const remove = await db.storage
        .from(doc.storage_bucket)
        .remove([doc.storage_path]);
      if (remove.error)
        throw Error("The report could not be removed. Try again.");
      const removed = await db
        .from("patient_vault_documents")
        .delete()
        .eq("id", doc.id)
        .eq("owner_id", actor.id);
      if (removed.error)
        throw Error("Report details could not be removed. Try again.");
      return NextResponse.json({ deleted: true });
    }
    if (b.action === "share") {
      return NextResponse.json({
        document: await shareVaultDocument(actor.id, b.id, b.caseId),
      });
    }
    throw Error("Choose a report action.");
  } catch (e) {
    return failure(e);
  }
}
