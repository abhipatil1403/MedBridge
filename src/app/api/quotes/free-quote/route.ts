import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { countryFor } from "@/lib/geography";
import {
  resolveInquiryPatient,
  setGuestSession,
  storeReport,
  workflowRpc,
} from "@/lib/workflow";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  try {
    const form = req.headers.get("content-type")?.includes("application/json")
      ? new Map(Object.entries(await req.json()))
      : await req.formData();
    const text = (key: string) => String(form.get(key) || "").trim();
    if (!text("notes") && !text("procedureName"))
      throw new Error("Describe your treatment or medical question.");
    for (const [field, table] of [
      ["hospitalId", "hospitals"],
      ["doctorId", "doctors"],
    ] as const) {
      if (!text(field)) continue;
      const r = await supabaseAdmin
        .from(table)
        .select("id")
        .eq("id", text(field))
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed")
        .maybeSingle();
      if (r.error || !r.data)
        throw Error(
          "This provider is no longer available for new enquiries. Please choose another provider.",
        );
    }
    const patient = await resolveInquiryPatient({
      name: text("patientName"),
      email: text("patientEmail"),
      phone: text("patientPhone"),
      country:
        countryFor(text("patientCountry"))?.name || text("patientCountry"),
    });
    const c = await workflowRpc("mb_workflow", {
      p_action: "inquiry",
      p_actor: patient.id,
      p_payload: {
        guestToken: patient.guestToken,
        patientProfile: patient.profile,
        summary:
          text("notes") || text("procedureName") || "Treatment quote requested",
        specialty: text("targetSpecialty") || "General Medicine",
        hospitalId: text("hospitalId") || null,
        doctorId: text("doctorId") || null,
        city: text("city") || "Delhi",
        tier: text("tier") || "Assisted",
      },
    });
    await setGuestSession(patient.guestToken);
    const file = form.get("file");
    let documentWarning: string | undefined;
    if (file instanceof File && file.size) {
      try {
        await storeReport(c.id, patient.id, file);
      } catch {
        documentWarning =
          "Case created. Report upload failed; retry from Documents in your case tracker.";
      }
    }
    return NextResponse.json({
      success: true,
      caseId: c.id,
      caseNumber: c.case_number,
      trackerUrl: "/patient/cases/" + c.id,
      documentWarning,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Inquiry failed" },
      { status: 400 },
    );
  }
}
