import { NextRequest } from "next/server";
import {
  consultationActor,
  readConsultation,
  baseUrl,
  consultFailure,
} from "@/lib/consultations";
import { utcCalendar } from "@/lib/consultation-policy";
export async function GET(req: NextRequest) {
  try {
    const c = await readConsultation(
      await consultationActor(),
      req.nextUrl.searchParams.get("id"),
    );
    if (!c.starts_at || c.status !== "confirmed" || c.payment_status !== "paid")
      throw Error(
        "Confirm and pay for the appointment before adding it to your calendar.",
      );
    return new Response(utcCalendar(c, baseUrl()), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="medbridge-consultation.ics"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return consultFailure(e);
  }
}
