import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  resolveInquiryPatient,
  setGuestSession,
  workflowRpc,
} from "@/lib/workflow";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (!b.doctorId || !["video", "written_opinion"].includes(b.consultType))
      throw new Error("Choose a specialist and consultation type");
    const { data: doctor, error } = await supabaseAdmin
      .from("doctors")
      .select("*")
      .eq("id", b.doctorId)
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed")
      .single();
    if (error || !doctor) throw new Error("Specialist unavailable");
    const patient = await resolveInquiryPatient({
      name: b.patientName,
      email: b.patientEmail,
      phone: b.patientPhone,
      country: b.patientCountry,
    });
    const c = await workflowRpc("mb_workflow", {
      p_action: "inquiry",
      p_actor: patient.id,
      p_payload: {
        guestToken: patient.guestToken,
        patientProfile: patient.profile,
        summary: b.conditionNotes || "Specialist consultation requested",
        specialty: doctor.specialty,
        hospitalId: doctor.primary_hospital_id,
        doctorId: doctor.id,
        city: doctor.city,
        tier: "Assisted",
        consultType:
          b.consultType === "video"
            ? "video_consult"
            : "written_second_opinion",
        slot: [b.slotDate, b.slotTime].filter(Boolean).join(" "),
        fee: b.consultType === "video" ? doctor.teleconsult_fee_usd : 119,
      },
    });
    await setGuestSession(patient.guestToken);
    return NextResponse.json({
      success: true,
      caseId: c.id,
      caseNumber: c.case_number,
      trackerUrl: "/patient/cases/" + c.id,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Consultation request failed",
      },
      { status: 400 },
    );
  }
}
