import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { processConsultationMail } from "@/lib/consultation-mail";
import {
  consultationActor,
  readConsultation,
  consultAction,
  consultFailure,
} from "@/lib/consultations";
import { validStart } from "@/lib/consultation-policy";
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor(),
      b = await req.json();
    await readConsultation(a, b.teleconsultationId);
    const c = await consultAction(a, "schedule", {
      id: b.teleconsultationId,
      startsAt: validStart(b.confirmedSlot),
      timezone: b.timezone || "Asia/Kolkata",
    });
    after(async () => {
      await processConsultationMail().catch(() => {});
    });
    return NextResponse.json({ success: true, teleconsultation: c });
  } catch (e) {
    return consultFailure(e);
  }
}
