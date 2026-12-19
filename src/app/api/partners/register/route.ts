import { getActor } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { businessInput } from "@/lib/partner-marketplace";
import { countryFor, normalizePhone, validTimezone } from "@/lib/geography";
import { signupErrorResponse } from "@/lib/signup-errors";
export async function POST(req: NextRequest) {
  let created: string | undefined;
  try {
    if (await getActor()) return NextResponse.json({error:"Sign out before registering a dedicated partner account."},{status:403});
    const b = await req.json();
    const payload = businessInput(b);
    const country = countryFor(b.country);
    const email =
      typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    if (
      !country ||
      !validTimezone(b.timezone) ||
      typeof b.applicant_name !== "string" ||
      b.applicant_name.trim().length < 2 ||
      typeof b.password !== "string" ||
      b.password.length < 8 ||
      b.password.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
      throw Error(
        "Add your name, country, email and a password of at least 8 characters.",
      );
    const phone = normalizePhone(String(b.phone || ""), country.code);
    const existing = await db
      .from("user_profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (existing.error)
      throw Error("Account availability could not be checked.");
    if (existing.data)
      throw Error(
        "This email already has an account. Sign in with a partner account, or use a dedicated business email. Existing patient accounts are not converted.",
      );
    const client = await createClient();
    const signup = await client.auth.signUp({
      email,
      password: b.password,
      options: {
        data: {
          full_name: b.applicant_name.trim().slice(0, 160),
          phone,
          country: country.name,
        },
        emailRedirectTo: new URL(
          "/auth/callback?next=/partner/services",
          req.url,
        ).toString(),
      },
    });
    if (signup.error) {
      const failure = signupErrorResponse(signup.error);
      return NextResponse.json(failure.body, { status: failure.status });
    }
    if (!signup.data.user?.identities?.length)
      throw Error(
        "Use a new dedicated partner email or sign in to your existing partner account.",
      );
    created = signup.data.user.id;
    const profile = await db
      .from("user_profiles")
      .update({
        role: "local_partner",
        full_name: b.applicant_name.trim().slice(0, 160),
        phone,
        country: country.name,
        country_code: country.code,
        timezone: b.timezone,
        is_active: true,
      })
      .eq("id", created);
    if (profile.error)
      throw Error("Your partner profile could not be prepared.");
    const saved = await db.rpc("mb_partner_apply", {
      p_actor: created,
      p_payload: payload,
    });
    if (saved.error)
      throw Error(
        "Your business application could not be saved. Please try again.",
      );
    created = undefined;
    return NextResponse.json({
      saved: true,
      redirectUrl: signup.data.session ? "/partner/services" : null,
      confirmationRequired: !signup.data.session,
    });
  } catch (e) {
    if (created) await db.auth.admin.deleteUser(created);
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Partner registration is unavailable.",
      },
      { status: 400 },
    );
  }
}
