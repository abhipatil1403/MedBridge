import { NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
export async function GET() {
  try {
    const profile = await getActor();
    return NextResponse.json({ profile, isAuthenticated: !!profile });
  } catch {
    return NextResponse.json({ profile: null, isAuthenticated: false });
  }
}
