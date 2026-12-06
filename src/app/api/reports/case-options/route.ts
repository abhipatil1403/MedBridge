import { NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function GET() {
  const actor = await getActor();
  if (!actor?.is_active || actor.role !== "patient")
    return NextResponse.json(
      { error: "Sign in with a patient account." },
      { status: 401 },
    );
  const r = await db
    .from("case_documents")
    .select("id,file_name,case:cases!inner(case_number,patient_id)")
    .eq("case.patient_id", actor.id)
    .order("created_at", { ascending: false })
    .limit(250);
  if (r.error)
    return NextResponse.json(
      { error: "Case reports could not be loaded." },
      { status: 503 },
    );
  return NextResponse.json(
    { documents: r.data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
