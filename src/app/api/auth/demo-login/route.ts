import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cookies } from "next/headers";
import { logAuditEvent } from "@/lib/audit";

const ROLE_REDIRECT_MAP: Record<string, string> = {
  patient: "/patient/cases",
  family_co_decider: "/patient/cases",
  coordinator: "/ops/copilot",
  case_manager: "/ops/cases",
  provider_owner: "/provider",
  compliance_reviewer: "/compliance",
  local_partner: "/partner",
  admin: "/admin",
};

const DEMO_EMAILS: Record<string, string> = {
  patient: "amara@demo.medbridge.in",
  coordinator: "priya.ops@medbridge.in",
  provider_owner: "rajesh.blk@medbridge.in",
  compliance_reviewer: "ananya.compliance@medbridge.in",
  local_partner: "delhi.mobility@medbridge.in",
  admin: "siddharth.admin@medbridge.in",
  case_manager: "vikram.case@medbridge.in",
};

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
    const body = await req.json();
    const { role, email } = body;

    const targetEmail = (
      !allowDemo ? user?.email : email || (role ? DEMO_EMAILS[role] : null)
    )?.toLowerCase();

    let query = supabaseAdmin.from("user_profiles").select("*");
    if (targetEmail) {
      query = query.ilike("email", targetEmail);
    } else if (role) {
      query = query.eq("role", role);
    } else {
      return NextResponse.json(
        { error: "Role or email is required" },
        { status: 400 },
      );
    }

    const { data: profile, error } = await query.limit(1).maybeSingle();

    if (error || !profile) {
      return NextResponse.json(
        {
          error: `User profile for role '${role}' or email '${targetEmail}' not found`,
        },
        { status: 404 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set("medbridge_demo_role", profile.role, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    cookieStore.set("medbridge_user_id", profile.id, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });

    await logAuditEvent({
      actorId: profile.id,
      action: "USER_LOGIN_DEMO",
      entityType: "user_profiles",
      entityId: profile.id,
      metadata: { role: profile.role, email: profile.email },
    });

    const redirectUrl = ROLE_REDIRECT_MAP[profile.role] || "/patient/cases";

    return NextResponse.json({
      success: true,
      profile,
      role: profile.role,
      redirectUrl,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
