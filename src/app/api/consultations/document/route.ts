import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  consultFailure,
  db,
} from "@/lib/consultations";
import { consultUuid, ConsultationError } from "@/lib/consultation-policy";
export async function GET(req: NextRequest) {
  try {
    const actor = await consultationActor();
    const c = await readConsultation(actor, req.nextUrl.searchParams.get("id"));
    if (!c.clinical_details_allowed)
      throw new ConsultationError("Clinical report access required.", 403);
    const docId = req.nextUrl.searchParams.get("documentId");
    if (!consultUuid(docId))
      throw new ConsultationError("Report unavailable.", 404);
    const { data, error } = await db
      .from("case_documents")
      .select("storage_path,storage_bucket")
      .is("revoked_at", null)
      .eq("id", docId)
      .eq("case_id", c.case_id)
      .maybeSingle();
    if (error || !data) throw new ConsultationError("Report unavailable.", 404);
    const { assertReportSafe } = await import("@/lib/report-safety");
    await assertReportSafe(
      data.storage_bucket || "case-vault",
      data.storage_path,
    );
    await db.from("document_access_events").insert({
      owner_id: c.patient_id,
      actor_id: actor.id,
      document_id: docId,
      case_id: c.case_id,
      action: "consultation_view",
    });
    const { data: signed, error: signError } = await db.storage
      .from(data.storage_bucket || "case-vault")
      .createSignedUrl(data.storage_path, 60);
    if (signError || !signed)
      throw new ConsultationError(
        "The report could not be opened. Please try again.",
        503,
      );
    const response = NextResponse.redirect(signed.signedUrl);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (e) {
    return consultFailure(e);
  }
}
