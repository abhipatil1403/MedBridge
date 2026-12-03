import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const activeRole = cookieStore.get('medbridge_demo_role')?.value;
    const userId = cookieStore.get('medbridge_user_id')?.value;

    if (!activeRole && !userId) {
      return NextResponse.json({ profile: null, isAuthenticated: false });
    }

    let query = supabaseAdmin.from('user_profiles').select('*');
    if (userId) {
      query = query.eq('id', userId);
    } else if (activeRole) {
      query = query.eq('role', activeRole);
    }

    const { data: profile } = await query.limit(1).maybeSingle();

    return NextResponse.json({
      profile: profile || null,
      isAuthenticated: !!profile,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
