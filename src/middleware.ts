import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ROLE_HOMES } from "@/lib/auth-navigation";
const ROLE_PERMISSIONS: Record<string, string[]> = {
  "/agent-context": Object.keys(ROLE_HOMES).filter(role => role !== "driver"),
  "/consultations": Object.keys(ROLE_HOMES).filter(role => role !== "driver"),
  "/ai": Object.keys(ROLE_HOMES).filter(role => role !== "driver"),
  "/patient": ["patient", "family_co_decider", "admin"],
  "/ops": ["coordinator", "case_manager", "admin"],
  "/provider": ["provider_owner", "doctor", "admin"],
  "/compliance": ["compliance_reviewer", "admin"],
  "/driver": ["driver"],
  "/partner": ["local_partner", "admin"],
  "/admin": ["admin"],
  "/profile": Object.keys(ROLE_HOMES).filter(role => role !== "driver"),
  "/workspace": Object.keys(ROLE_HOMES).filter(role => role !== "driver"),
};
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const prefix = Object.keys(ROLE_PERMISSIONS).find(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  if (!prefix) return NextResponse.next();
  let res = NextResponse.next({ request: req });
  const redirect = (path: string) => {
    const destination = NextResponse.redirect(new URL(path, req.url));
    for (const cookie of res.cookies.getAll()) destination.cookies.set(cookie);
    destination.headers.set("Cache-Control", "private, no-store");
    return destination;
  };
  if (
    prefix === "/patient" &&
    /^[a-f0-9]{64}$/.test(
      req.cookies.get("medbridge_guest_session")?.value || "",
    )
  )
    return res;
  const allowDemo =
    process.env.NODE_ENV !== "production" &&
    process.env.MEDBRIDGE_ENABLE_DEMO_AUTH === "true";
  const demoId = allowDemo
    ? req.cookies.get("medbridge_user_id")?.value
    : undefined;
  let id: string | undefined;
  let assurance: unknown;
  try {
    const client = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (
            values: { name: string; value: string; options: CookieOptions }[],
          ) => {
            values.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({ request: req });
            values.forEach(({ name, value, options }) =>
              res.cookies.set(name, value, options),
            );
          },
        },
      },
    );
    const { data } = await client.auth.getClaims();
    id = data?.claims?.sub || demoId;
    assurance = data?.claims?.aal;
    if (pathname !== "/profile/security" && id && assurance !== "aal2") {
      const verified = await client.auth.getUser();
      if (verified.data.user?.factors?.some((f) => f.status === "verified"))
        return redirect("/profile/security");
    }
  } catch {
    id = demoId;
  }
  if (!id) {
    const next = encodeURIComponent(pathname + req.nextUrl.search);
    return redirect("/login?next=" + next);
  }
  // Match the same authoritative role used by server pages. Editable Auth metadata
  // must neither grant a workspace nor bounce a legitimate staff login to Patient.
  const { data: profile, error } = await supabaseAdmin
    .from("user_profiles")
    .select("role,is_active")
    .eq("id", id)
    .maybeSingle();
  if (error) return redirect("/login?error=connection");
  if (!profile || !profile.is_active) return redirect("/login?error=profile");
  if (
    pathname !== "/profile/security" &&
    process.env.MEDBRIDGE_REQUIRE_STAFF_MFA === "true" &&
    [
      "admin",
      "coordinator",
      "case_manager",
      "provider_owner",
      "doctor",
      "compliance_reviewer",
    ].includes(profile.role) &&
    assurance !== "aal2"
  )
    return redirect("/profile/security");
  if (!ROLE_PERMISSIONS[prefix].includes(profile.role))
    return redirect(ROLE_HOMES[profile.role] || "/profile");
  return res;
}
export const config = {
  matcher: [
    "/agent-context",
    "/patient/:path*",
    "/ops/:path*",
    "/compliance/:path*",
    "/provider/:path*",
    "/driver/:path*",
    "/partner/:path*",
    "/admin/:path*",
    "/profile/:path*",
    "/ai/:path*",
    "/consultations/:path*",
    "/workspace/:path*",
  ],
};
