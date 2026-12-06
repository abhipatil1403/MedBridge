import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const allowDemo =
      process.env.NODE_ENV !== "production" &&
      process.env.MEDBRIDGE_ENABLE_DEMO_AUTH === "true";
    if (!allowDemo)
      return NextResponse.json(
        {
          error:
            "Demo role switching is disabled. Use your own account to sign in.",
        },
        { status: 403 },
      );
    const {
      data: { user },
    } = await (await createClient()).auth.getUser();
    if (!allowDemo && !user)
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const { role } = await req.json();

    if (!role) {
      return NextResponse.json({ error: "Role is required" }, { status: 400 });
    }

    const { data: profile, error } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .eq(allowDemo ? "role" : "id", allowDemo ? role : user!.id)
      .limit(1)
      .single();

    if (error || !profile) {
      return NextResponse.json(
        { error: `User profile for role '${role}' not found` },
        { status: 404 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set("medbridge_demo_role", role, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    cookieStore.set("medbridge_user_id", profile.id, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    return NextResponse.json({ success: true, profile });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
