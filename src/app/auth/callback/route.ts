import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loginDestination } from "@/lib/auth-navigation";
import { getActor } from "@/lib/workflow";
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (code) {
    const { error } = await (
      await createClient()
    ).auth.exchangeCodeForSession(code);
    if (!error) {
      const actor = await getActor();
      return NextResponse.redirect(
        new URL(
          loginDestination(
            actor?.role || "patient",
            req.nextUrl.searchParams.get("next"),
          ),
          req.url,
        ),
      );
    }
  }
  return NextResponse.redirect(new URL("/login?error=confirmation", req.url));
}
