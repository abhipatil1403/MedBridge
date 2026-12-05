import { after } from "next/server";
import { processConsultationMail } from "@/lib/consultation-mail";
import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  consultAction,
  consultFailure,
} from "@/lib/consultations";
import { validStart, consultUuid } from "@/lib/consultation-policy";
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor(),
      b = await req.json();
    after(async () => {
      await processConsultationMail().catch(() => {});
    });
    if (
      !consultUuid(b.doctorId) ||
      !consultUuid(b.requestId) ||
      !["video", "written_opinion"].includes(b.consultType)
    )
      throw Error("Choose a specialist and consultation type.");
    if (
      typeof b.conditionNotes !== "string" ||
      !b.conditionNotes.trim() ||
      b.conditionNotes.length > 8000
    )
      throw Error("Describe your question in up to 8,000 characters.");
    const preferredStart =
      b.consultType === "video" ? validStart(b.preferredStart) : null;
    const timezone =
      typeof b.timezone === "string" ? b.timezone : "Asia/Kolkata";
    try {
      new Intl.DateTimeFormat("en", { timeZone: timezone });
    } catch {
      throw Error("Choose a valid timezone.");
    }
    const c = await consultAction(a, "book", {
      doctorId: b.doctorId,
      type: b.consultType,
      requestId: b.requestId,
      notes: b.conditionNotes.trim(),
      preferredStart,
      timezone,
    });
    return NextResponse.json({
      success: true,
      caseId: c.case_id,
      consultationId: c.id,
      trackerUrl: "/consultations/" + c.id,
    });
  } catch (e) {
    return consultFailure(e);
  }
}
