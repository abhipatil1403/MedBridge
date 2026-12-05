import { after } from "next/server";
import { processConsultationMail } from "@/lib/consultation-mail";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/consultations";
import { verifyHmac } from "@/lib/consultation-policy";
import { captureAndSave } from "@/lib/razorpay";
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!process.env.RAZORPAY_WEBHOOK_SECRET)
    return NextResponse.json(
      { error: "Webhook is not configured." },
      { status: 503 },
    );
  if (
    !verifyHmac(
      raw,
      req.headers.get("x-razorpay-signature"),
      process.env.RAZORPAY_WEBHOOK_SECRET,
    )
  )
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  try {
    after(async () => {
      await processConsultationMail().catch(() => {});
    });
    const b = JSON.parse(raw),
      p = b.payload?.payment?.entity;
    if (
      ["payment.captured", "order.paid", "payment.authorized"].includes(
        b.event,
      ) &&
      p?.order_id
    ) {
      const { data: order } = await db
        .from("consultation_payments")
        .select("*")
        .eq("order_id", p.order_id)
        .maybeSingle();
      if (order) await captureAndSave(order, p.id);
    }
    if (b.event === "refund.processed") {
      const r = b.payload?.refund?.entity;
      if (r?.payment_id) {
        const { data: order } = await db
          .from("consultation_payments")
          .select("*")
          .eq("payment_id", r.payment_id)
          .maybeSingle();
        if (order && r.amount === order.amount) {
          await db
            .from("consultation_payments")
            .update({ status: "refunded", refund_id: r.id })
            .eq("id", order.id);
          await db
            .from("teleconsultations")
            .update({ payment_status: "refunded" })
            .eq("id", order.consultation_id);
        }
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Payment event could not be processed." },
      { status: 503 },
    );
  }
}
