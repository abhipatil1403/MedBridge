import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  requireManager,
  consultFailure,
  db,
} from "@/lib/consultations";
import {
  roomWindow,
  mayJoinConsultation,
  ConsultationError,
} from "@/lib/consultation-policy";
import { roomToken, livekitService, consultationRoomName } from "@/lib/livekit";
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor(),
      b = await req.json(),
      c = await readConsultation(a, b.id);
    if (!mayJoinConsultation(a, c))
      throw new ConsultationError(
        "You are not a participant in this appointment.",
        403,
      );
    const settled = await db
      .from("consultation_payments")
      .select("id")
      .eq("consultation_id", c.id)
      .eq("status", "captured")
      .limit(1);
    if (settled.error)
      throw new ConsultationError(
        "Payment verification is temporarily unavailable.",
        503,
      );
    if (!settled.data?.length)
      throw new ConsultationError(
        "A verified payment is required before joining. Open your appointment or contact the care team.",
        409,
      );
    const window = roomWindow(c);
    if (!window.open) throw new ConsultationError(window.reason, 409);
    if (b.action === "admit") {
      if (a.id === c.patient_id)
        throw new ConsultationError(
          "Only a clinical host can admit participants.",
          403,
        );
      if (b.identity !== c.patient_id)
        throw new ConsultationError(
          "Only this appointment’s patient can be admitted.",
          403,
        );
      await livekitService().updateParticipant(
        consultationRoomName(c),
        b.identity,
        {
          metadata: JSON.stringify({
            role: "patient",
            admitted: true,
            consultationId: c.id,
          }),
          permission: {
            canPublish: true,
            canSubscribe: true,
            canPublishData: true,
            canUpdateMetadata: false,
          },
        },
      );
      return NextResponse.json({ admitted: true });
    }
    await livekitService().createRoom({
      name: consultationRoomName(c),
      emptyTimeout: 300,
      departureTimeout: 60,
      maxParticipants: 6,
    });
    return NextResponse.json(await roomToken(a, c), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return consultFailure(e);
  }
}
