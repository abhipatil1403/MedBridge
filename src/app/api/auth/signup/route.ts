import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { signupErrorResponse } from "@/lib/signup-errors";
import { loginDestination } from "@/lib/auth-navigation";
import { countryFor, normalizePhone, validTimezone } from "@/lib/geography";
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const name = typeof b.name === "string" ? b.name.trim().slice(0, 160) : "";
    const email =
      typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    const password = typeof b.password === "string" ? b.password : "";
    const selectedCountry = countryFor(b.country);
    const country = selectedCountry?.name || "";
    let phone = "";
    try {
      phone = normalizePhone(
        typeof b.phone === "string" ? b.phone : "",
        country,
      );
    } catch {
      return NextResponse.json(
        {
          error:
            "Enter a valid phone number and select its country calling code.",
        },
        { status: 400 },
      );
    }
    const timezone = validTimezone(b.timezone) ? b.timezone : null;
    if (
      !name ||
      !phone ||
      !country ||
      !timezone ||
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
        data: {
          full_name: name,
          phone,
          country,
          country_code: selectedCountry?.code,
          timezone,
        },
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
      const preferences = await supabaseAdmin
        .from("user_profiles")
        .update({ country_code: selectedCountry!.code, timezone })
        .eq("id", data.user.id);
      if (preferences.error)
        return NextResponse.json(
          {
            error:
              "Your account was created, but timezone preferences could not be saved. Contact the care team before booking.",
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
