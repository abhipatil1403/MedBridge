import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const ROLE_PERMISSIONS: Record<string, string[]> = {
  '/patient': ['patient', 'family_co_decider', 'admin'],
  '/ops': ['coordinator', 'case_manager', 'admin'],
  '/provider': ['provider_owner', 'doctor', 'admin'],
  '/compliance': ['compliance_reviewer', 'admin'],
  '/partner': ['local_partner', 'admin'],
  '/admin': ['admin'],
  '/profile': ['patient', 'family_co_decider', 'coordinator', 'case_manager', 'provider_owner', 'doctor', 'compliance_reviewer', 'local_partner', 'admin'],
};

const ROLE_HOMES: Record<string, string> = {
  patient: '/patient/cases',
  family_co_decider: '/patient/cases',
  coordinator: '/ops/copilot',
  case_manager: '/ops/cases',
  provider_owner: '/provider',
  doctor: '/provider',
  compliance_reviewer: '/compliance',
  local_partner: '/partner',
  admin: '/admin',
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Find matching protected prefix
  const matchedPrefix = Object.keys(ROLE_PERMISSIONS).find((prefix) =>
    pathname.startsWith(prefix)
  );

  // If not a protected route, let it pass directly
  if (!matchedPrefix) {
    return NextResponse.next();
  }

  let res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  // Guest tracker pages verify the opaque token against the requested case server-side.
  if (pathname.startsWith('/patient') && /^[a-f0-9]{64}$/.test(req.cookies.get('medbridge_guest_session')?.value || '')) return res;

  // Check custom/demo auth cookies first
  const allowDemo=process.env.NODE_ENV!=='production' || process.env.MEDBRIDGE_ENABLE_DEMO_AUTH==='true';
  const demoRole = allowDemo?req.cookies.get('medbridge_demo_role')?.value:undefined;
  const demoUserId = allowDemo?req.cookies.get('medbridge_user_id')?.value:undefined;

  // Initialize Supabase SSR client to refresh session cookies
  let supabaseUser: { id: string; email?: string; user_metadata?: Record<string, any> } | null = null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return req.cookies.getAll();
          },
          setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
            cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({
              request: req,
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              res.cookies.set(name, value, options)
            );
          },
        },
      });

      const { data: { user } } = await supabase.auth.getUser();
      supabaseUser = user;
    } catch {
      // In SSR edge environments, catch and gracefully fall through to demo cookies
    }
  }

  const isAuthenticated = Boolean(demoRole || demoUserId || supabaseUser);

  // If completely unauthenticated, redirect to login with return path
  if (!isAuthenticated) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Determine effective user role
  const effectiveRole = demoRole || (supabaseUser?.user_metadata?.role as string) || 'patient';

  // Verify role permissions against matrix
  const allowedRoles = ROLE_PERMISSIONS[matchedPrefix];
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    // Role not authorized for this specific area -> redirect to authorized home
    const authorizedHome = ROLE_HOMES[effectiveRole] || '/patient/cases';
    const redirectUrl = new URL(authorizedHome, req.url);
    redirectUrl.searchParams.set('unauthorized', '1');
    return NextResponse.redirect(redirectUrl);
  }

  return res;
}

export const config = {
  matcher: [
    '/patient/:path*',
    '/ops/:path*',
    '/compliance/:path*',
    '/provider/:path*',
    '/partner/:path*',
    '/admin/:path*',
    '/profile/:path*',
  ],
};
