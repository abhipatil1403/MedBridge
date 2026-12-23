import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { processConsultationMail } from "@/lib/consultation-mail";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  const expected = process.env.CONSULTATION_CRON_SECRET,
    token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (
    !expected ||
    !token ||
    Buffer.byteLength(token) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  )
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const {deliverPush}=await import("@/lib/push-delivery");
    const push=await deliverPush().catch(()=>({pending:true}));
    const { closeExpiredConsultationRooms } = await import("@/lib/livekit");
    await closeExpiredConsultationRooms();
    const { refundPendingPayments } = await import("@/lib/razorpay");
    const refunds = await refundPendingPayments().catch(() => ({
      pending: true,
    }));
    const mail=await processConsultationMail();
    const {supabaseAdmin}=await import("@/lib/supabase/admin");
    const openings=await supabaseAdmin.rpc("mb_offer_openings",{doc:null});
    return NextResponse.json({ ...mail, refunds, push, openings:openings.error?"pending":openings.data });
  } catch {
    return NextResponse.json(
      { error: "The reminder worker could not finish." },
      { status: 503 },
    );
  }
}
