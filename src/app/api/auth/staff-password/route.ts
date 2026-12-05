import { NextRequest, NextResponse } from "next/server";
import { consultationActor, consultFailure } from "@/lib/consultations";
import { createClient } from "@/lib/supabase/server";
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor();
    if (a.role !== "doctor") throw Error("Specialist account required.");
    const { password } = await req.json();
    if (
      typeof password !== "string" ||
      password.length < 12 ||
      password.length > 128
    )
      throw Error("Use a password of 12 to 128 characters.");
    const { error } = await (
      await createClient()
    ).auth.updateUser({ password });
    if (error)
      throw Error("The password could not be updated. Please try again.");
    return NextResponse.json({ saved: true });
  } catch (e) {
    return consultFailure(e);
  }
}
