import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  try {
    const client = await createClient();
    const { error } = await client.auth.signOut();
    if (error) throw error;
    const cookieStore = await cookies();
    cookieStore.delete("medbridge_demo_role");
    cookieStore.delete("medbridge_user_id");
    cookieStore.delete("medbridge_guest_session");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
