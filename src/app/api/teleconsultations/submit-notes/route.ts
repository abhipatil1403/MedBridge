import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  consultAction,
  requireManager,
  consultFailure,
  db,
} from "@/lib/consultations";
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor(),
      b = await req.json(),
      c = await readConsultation(a, b.teleconsultationId);
    requireManager(a, c);
    const notes = b.doctorSummaryNotes || b.summaryNotes;
    if (typeof notes !== "string" || !notes.trim() || notes.length > 10000)
      throw Error("Enter a specialist summary of up to 10,000 characters.");
    if (c.consult_type === "video_consult")
      return NextResponse.json({
        success: true,
        teleconsultation: await consultAction(a, "complete", {
          id: c.id,
          notes,
        }),
      });
    const { data, error } = await db
      .from("teleconsultations")
      .update({
        doctor_summary_notes: notes,
        status: "completed",
        workflow_state: "completed",
      })
      .eq("id", c.id)
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json({ success: true, teleconsultation: data });
  } catch (e) {
    return consultFailure(e);
  }
}
