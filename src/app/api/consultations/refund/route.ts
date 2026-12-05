import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  requireManager,
  consultFailure,
  db,
} from "@/lib/consultations";
import { razorpayRequest } from "@/lib/razorpay";
export async function POST(req: NextRequest) {
  try {
    const actor = await consultationActor(),
      b = await req.json(),
      c = await readConsultation(actor, b.id);
    requireManager(actor, c);
    const { refundPendingPayments } = await import("@/lib/razorpay");
    const result = await refundPendingPayments(c.id);
    if (!result.configured)
      throw Object.assign(
        Error("Configure the payment gateway before processing refunds."),
        { status: 503 },
      );
    return NextResponse.json({
      status: result.refunded ? "refunded" : "processing",
    });
  } catch (e) {
    return consultFailure(e);
  }
}
