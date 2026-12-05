import { ConsultationError, verifyHmac } from "./consultation-policy";
export function razorpayConfig() {
  const key = process.env.RAZORPAY_KEY_ID,
    secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret)
    throw new ConsultationError(
      "Online payment is being set up. Your appointment request is saved; please check back or contact your care team.",
      503,
    );
  return { key, secret };
}
export async function razorpayRequest(path: string, body?: unknown) {
  const { key, secret } = razorpayConfig();
  const r = await fetch("https://api.razorpay.com/v1" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization:
        "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const d = await r.json();
  if (!r.ok)
    throw new ConsultationError(
      "The payment service could not complete this step. Please retry from your appointment.",
      502,
    );
  return d;
}
export function verifyCheckout(
  order: string,
  payment: string,
  signature: string,
) {
  return verifyHmac(order + "|" + payment, signature, razorpayConfig().secret);
}
export async function captureAndSave(order: any, paymentId: string) {
  const { db } = await import("./consultations");
  let payment = await razorpayRequest(
    "/payments/" + encodeURIComponent(paymentId),
  );
  if (
    payment.order_id !== order.order_id ||
    payment.amount !== order.amount ||
    payment.currency !== order.currency
  )
    throw new ConsultationError(
      "Payment details do not match this appointment.",
      409,
    );
  if (payment.status === "authorized")
    payment = await razorpayRequest(
      "/payments/" + encodeURIComponent(paymentId) + "/capture",
      { amount: order.amount, currency: order.currency },
    );
  if (payment.status !== "captured")
    throw new ConsultationError(
      "Your payment is still processing. Refresh the appointment in a moment.",
      409,
    );
  const { data, error } = await db.rpc("mb_consult_capture", {
    p_order: order.order_id,
    p_payment: paymentId,
    p_amount: payment.amount,
    p_currency: payment.currency,
  });
  if (error)
    throw new ConsultationError(
      "Payment received but confirmation is pending. Refresh your appointment; do not pay again.",
      503,
    );
  return data;
}

export async function refundPendingPayments(consultationId?: string) {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    return { configured: false, refunded: 0 };
  const { db } = await import("./consultations");
  let query = db
    .from("consultation_payments")
    .select("*")
    .eq("status", "refund_pending")
    .limit(3);
  if (consultationId) query = query.eq("consultation_id", consultationId);
  const { data, error } = await query;
  if (error) throw Error("Refunds could not be loaded.");
  let refunded = 0;
  for (const order of data || []) {
    if (!order.payment_id) continue;
    const refunds = await razorpayRequest(
      "/payments/" + encodeURIComponent(order.payment_id) + "/refunds",
    );
    let refund = refunds.items?.find(
      (r: any) => r.amount === order.amount && r.status !== "failed",
    );
    if (!refund)
      refund = await razorpayRequest(
        "/payments/" + encodeURIComponent(order.payment_id) + "/refund",
        {
          amount: order.amount,
          receipt: order.id,
          notes: { consultation_id: order.consultation_id },
        },
      );
    const processed = refund.status === "processed";
    await db
      .from("consultation_payments")
      .update({
        refund_id: refund.id,
        status: processed ? "refunded" : "refund_pending",
      })
      .eq("id", order.id);
    if (processed) {
      const { data: c } = await db
        .from("teleconsultations")
        .select("status")
        .eq("id", order.consultation_id)
        .single();
      if (c?.status === "cancelled")
        await db
          .from("teleconsultations")
          .update({ payment_status: "refunded" })
          .eq("id", order.consultation_id);
      refunded++;
    }
  }
  return { configured: true, refunded };
}
