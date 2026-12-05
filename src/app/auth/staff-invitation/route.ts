import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token_hash"),
    type = req.nextUrl.searchParams.get("type");
  if (!token || !["invite", "magiclink"].includes(type || ""))
    return NextResponse.redirect(new URL("/login?error=invitation", req.url));
  const client = await createClient();
  const { data, error } = await client.auth.verifyOtp({
    token_hash: token,
    type: type as "invite" | "magiclink",
  });
  if (error || !data.user)
    return NextResponse.redirect(new URL("/login?error=invitation", req.url));
  const { data: profile } = await db
    .from("user_profiles")
    .select("role,is_active")
    .eq("id", data.user.id)
    .single();
  if (profile?.role !== "doctor" || !profile.is_active) {
    await client.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=profile", req.url));
  }
  return NextResponse.redirect(new URL("/profile/password", req.url));
}
