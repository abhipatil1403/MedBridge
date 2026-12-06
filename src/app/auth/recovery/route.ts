import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function GET(req: NextRequest) {
  const hash = req.nextUrl.searchParams.get("token_hash");
  if (hash && /^[a-f0-9]{64}$/i.test(hash)) {
    const client = await createClient(),
      r = await client.auth.verifyOtp({ type: "recovery", token_hash: hash });
    if (!r.error) {
      const response = NextResponse.redirect(
        new URL("/reset-password", req.url),
      );
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Referrer-Policy", "no-referrer");
      return response;
    }
  }
  return NextResponse.redirect(
    new URL("/forgot-password?error=expired", req.url),
  );
}
