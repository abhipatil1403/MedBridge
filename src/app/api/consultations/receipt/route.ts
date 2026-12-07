import { NextRequest, NextResponse } from "next/server";
import { renderConsultationReceipt } from "@/lib/consultation-receipt";
import {
  consultationActor,
  readConsultation,
  db,
  consultFailure,
} from "@/lib/consultations";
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
      renderConsultationReceipt(c, r.data, a.timezone || "UTC"),
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy":
            "default-src 'none'; img-src 'self'; font-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
          "X-Content-Type-Options": "nosniff",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      },
    );
  } catch (e) {
    return consultFailure(e);
  }
}
