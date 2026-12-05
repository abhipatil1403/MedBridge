import { NextResponse } from "next/server";
import { consultationActor, consultFailure } from "@/lib/consultations";

/** Booking needs identity only, never the patient's appointment history. */
export async function GET() {
  try {
    const actor = await consultationActor();
    return NextResponse.json(
      { actor },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return consultFailure(error);
  }
}
