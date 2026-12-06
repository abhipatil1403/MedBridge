import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loginDestination } from "@/lib/auth-navigation";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  const json = (body: unknown, status = 200) =>
    NextResponse.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Check your email and password." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Enter your email and password." }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (
    !email ||
    email.length > 254 ||
    typeof body.password !== "string" ||
    !body.password
  ) {
    return json({ error: "Enter your email and password." }, 400);
  }
  try {
    const client = await createClient();
    // Writes session cookies before the browser starts the authenticated navigation.
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: body.password,
    });
    if (error || !data.user) {
      const status =
        error?.status === 429
          ? 429
          : error?.status && error.status >= 500
            ? 503
            : 401;
      return json(
        {
          error:
            status === 503
              ? "Sign in is temporarily unavailable. Please try again."
              : error?.message || "Check your email and password.",
        },
        status,
      );
    }
    const cookieStore = await cookies();
    for (const name of [
      "medbridge_demo_role",
      "medbridge_user_id",
      "medbridge_guest_session",
    ])
      cookieStore.delete(name);
    // The sign-in response already verified the user: no second getUser round trip.
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("role,is_active")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError || !profile)
      return json(
        { error: "Your care profile could not be loaded. Please try again." },
        503,
      );
    if (!profile.is_active) {
      await client.auth.signOut();
      return json(
        { error: "Your account is inactive. Contact your care team." },
        403,
      );
    }
    const claims = await client.auth.getClaims();
    const requireSetup =
      process.env.MEDBRIDGE_REQUIRE_STAFF_MFA === "true" &&
      [
        "admin",
        "coordinator",
        "case_manager",
        "doctor",
        "provider_owner",
        "compliance_reviewer",
      ].includes(profile.role);
    return json({
      redirectUrl:
        (data.user.factors?.some((f) => f.status === "verified") ||
          requireSetup) &&
        claims.data?.claims?.aal !== "aal2"
          ? "/profile/security"
          : loginDestination(profile.role, body.next),
    });
  } catch {
    return json(
      { error: "Unable to connect. Please try signing in again." },
      503,
    );
  }
}
