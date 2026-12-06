import { after } from "next/server";
import { processConsultationMail } from "@/lib/consultation-mail";
import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  consultFailure,
  db,
} from "@/lib/consultations";
import { ConsultationError } from "@/lib/consultation-policy";
import {
  razorpayConfig,
  razorpayRequest,
  verifyCheckout,
  captureAndSave,
} from "@/lib/razorpay";
import { GET as fx } from "@/app/api/fx-rates/route";
import {
  checkoutAmount,
  enabledCheckoutCurrencies,
} from "@/lib/checkout-currency";
export async function GET() {
  return NextResponse.json(
    { currencies: enabledCheckoutCurrencies() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: NextRequest) {
  let creating: string | undefined;
  try {
    const a = await consultationActor(),
      b = await req.json(),
      c = await readConsultation(a, b.id);
    after(async () => {
      await processConsultationMail().catch(() => {});
    });
    if (a.id !== c.patient_id)
      throw new ConsultationError(
        "Only the patient can pay for this appointment.",
        403,
      );
    if (b.action === "verify") {
      const { data: order } = await db
        .from("consultation_payments")
        .select("*")
        .eq("consultation_id", c.id)
        .eq("order_id", String(b.orderId))
        .eq("patient_id", a.id)
        .maybeSingle();
      if (
        !order ||
        !/^pay_[A-Za-z0-9]+$/.test(b.paymentId || "") ||
        !verifyCheckout(order.order_id, b.paymentId, b.signature)
      )
        throw new ConsultationError(
          "Payment could not be verified. Open the appointment to check its status.",
          400,
        );
      return NextResponse.json(await captureAndSave(order, b.paymentId));
    }
    if (c.payment_status === "paid") return NextResponse.json({ paid: true });
    if (
      c.workflow_state !== "awaiting_payment" ||
      c.status === "cancelled" ||
      !c.starts_at ||
      Date.parse(c.payment_due_at) <= Date.now()
    )
      throw new ConsultationError(
        "The offered payment window has ended. Ask your provider to confirm a new time.",
        409,
      );
    const config = razorpayConfig();
    const { data: existing, error: existingError } = await db
      .from("consultation_payments")
      .select("*")
      .eq("consultation_id", c.id)
      .eq("schedule_version", c.schedule_version)
      .in("status", ["creating", "created"])
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing?.order_id) {
      const remote = await razorpayRequest(
        "/orders/" + encodeURIComponent(existing.order_id) + "/payments",
      );
      const paid = remote.items?.find(
        (p: any) => p.status === "captured" || p.status === "authorized",
      );
      if (paid)
        return NextResponse.json(await captureAndSave(existing, paid.id));
      return NextResponse.json({
        orderId: existing.order_id,
        key: existing.key_id,
        amount: existing.amount,
        currency: existing.currency,
        appointmentId: c.id,
      });
    }
    if (existing)
      throw new ConsultationError(
        "The payment session is being prepared. Retry in a moment.",
        409,
      );
    const rates = await (await fx()).json();
    if (rates.source === "fallback_offline")
      throw new ConsultationError(
        "The payment exchange rate is temporarily unavailable. Please try again shortly.",
        503,
      );
    const requested = typeof b.currency === "string" ? b.currency : "INR";
    const currency = enabledCheckoutCurrencies().includes(requested)
      ? requested
      : "INR";
    const amount = checkoutAmount(c.fee_usd, rates.rates[currency]);
    const id = crypto.randomUUID();
    const inserted = await db.from("consultation_payments").insert({
      id,
      consultation_id: c.id,
      patient_id: a.id,
      amount,
      currency,
      fx_rate: rates.rates[currency],
      key_id: config.key,
      schedule_version: c.schedule_version,
      lease_until: new Date(Date.now() + 20 * 60_000).toISOString(),
    });
    if (inserted.error)
      throw new ConsultationError(
        "A checkout is already being prepared. Refresh this appointment.",
        409,
      );
    creating = id;
    const order = await razorpayRequest("/orders", {
      amount,
      currency,
      receipt: id,
      notes: {
        consultation_id: c.id,
        schedule_version: String(c.schedule_version),
      },
    });
    const saved = await db
      .from("consultation_payments")
      .update({ order_id: order.id, status: "created" })
      .eq("id", id);
    if (saved.error)
      throw new ConsultationError(
        "Checkout is being recovered. Please do not retry payment until the appointment refreshes.",
        503,
      );
    creating = undefined;
    return NextResponse.json({
      orderId: order.id,
      key: config.key,
      amount,
      currency,
      appointmentId: c.id,
    });
  } catch (e) {
    if (creating)
      await db
        .from("consultation_payments")
        .update({ status: "failed", lease_until: null })
        .eq("id", creating)
        .eq("status", "creating");
    return consultFailure(e);
  }
}
