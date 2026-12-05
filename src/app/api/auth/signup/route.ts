import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { signupErrorResponse } from "@/lib/signup-errors";
import { loginDestination } from "@/lib/auth-navigation";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const name = typeof b.name === "string" ? b.name.trim().slice(0, 160) : "";
    const email =
      typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    const password = typeof b.password === "string" ? b.password : "";
    const phone =
      typeof b.phone === "string" ? b.phone.trim().slice(0, 160) : "";
    const country =
      typeof b.country === "string" ? b.country.trim().slice(0, 160) : "";
    if (
      !name ||
      !phone ||
      !country ||
      password.length < 8 ||
      password.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
      return NextResponse.json(
        {
          error:
            "Enter your contact details and a password of at least 8 characters.",
        },
        { status: 400 },
      );
    const client = await createClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone, country },
        emailRedirectTo: new URL(
          "/auth/callback?next=" +
            encodeURIComponent(loginDestination("patient", b.next)),
          req.url,
        ).toString(),
      },
    });
    if (error) {
      const failure = signupErrorResponse(error);
      console.error("Signup rejected by Auth", {
        code: error.code,
        status: error.status,
      });
      return NextResponse.json(failure.body, { status: failure.status });
    }
    if (data.user && data.user.identities?.length) {
      const { error: profileError } = await supabaseAdmin
        .from("user_profiles")
        .upsert(
          {
            id: data.user.id,
            full_name: name,
            email,
            phone,
            country,
            role: "patient",
            preferred_language: "English",
            is_active: true,
          },
          { onConflict: "id", ignoreDuplicates: true },
        );
      if (profileError)
        return NextResponse.json(
          {
            error:
              "Account created, but your care profile needs support before signing in.",
          },
          { status: 503 },
        );
    }
    return NextResponse.json({
      success: true,
      ...(data.session
        ? { redirectUrl: loginDestination("patient", b.next) }
        : {}),
    });
  } catch {
    return NextResponse.json(
      { error: "Account registration unavailable. Please try again." },
      { status: 503 },
    );
  }
}
