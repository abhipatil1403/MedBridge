import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  db,
  consultFailure,
} from "@/lib/consultations";
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export async function GET(req: NextRequest) {
  try {
    const a = await consultationActor(),
      c = await readConsultation(a, req.nextUrl.searchParams.get("id"));
    if (!["admin", "patient", "coordinator", "case_manager"].includes(a.role))
      throw Error("Payment record access required.");
    const r = await db
      .from("consultation_payments")
      .select(
        "id,amount,currency,status,captured_at,payment_id,order_id,refund_id,key_id",
      )
      .eq("consultation_id", c.id)
      .in("status", ["captured", "refund_pending", "refunded"])
      .order("created_at", { ascending: false });
    if (r.error || !r.data.length)
      throw Error("No captured payment record is available yet.");
    return new NextResponse(
      `<!doctype html><html lang="en"><meta charset="utf-8"><title>Consultation payment receipt</title><style>body{font:16px system-ui;color:#0b1f3a;max-width:760px;margin:48px auto;padding:24px}td,th{text-align:left;padding:12px;border-bottom:1px solid #ddd}button{padding:12px;border-radius:24px;background:#0b5c4c;color:white}@media print{button{display:none}}</style><h1>MedBridge India</h1><h2>Consultation payment receipt</h2><p>${esc(c.patient?.full_name)} · ${esc(c.doctor?.full_name)}</p><p>Appointment ${esc(c.id)}</p>${r.data.map((p) => `<section><h3>${p.key_id.startsWith("rzp_test_") ? "TEST MODE — no real money transferred" : "Payment record"}</h3><table><tr><th>Payment reference</th><td>${esc(p.payment_id)}</td></tr><tr><th>Order</th><td>${esc(p.order_id)}</td></tr><tr><th>Amount charged</th><td>${esc(new Intl.NumberFormat("en", { style: "currency", currency: p.currency }).format(p.amount / 10 ** new Intl.NumberFormat("en", { style: "currency", currency: p.currency }).resolvedOptions().maximumFractionDigits!))}</td></tr><tr><th>Captured</th><td>${esc(p.captured_at)}</td></tr><tr><th>Status</th><td>${esc(p.status)}</td></tr>${p.refund_id ? `<tr><th>Refund</th><td>${esc(p.refund_id)}</td></tr>` : ""}</table></section>`).join("")}<p>This records the gateway transaction. It is not a hospital tax invoice. Your provider supplies any required clinical-service invoice. Refunds are tracked against the original transaction.</p><button onclick="print()">Print / save PDF</button></html>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (e) {
    return consultFailure(e);
  }
}
