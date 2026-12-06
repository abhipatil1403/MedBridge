import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { consultUuid } from "@/lib/consultation-policy";
export async function GET(req: NextRequest) {
  const doctorId = req.nextUrl.searchParams.get("doctorId");
  if (!consultUuid(doctorId))
    return NextResponse.json(
      { error: "Choose a specialist." },
      { status: 400 },
    );
  const [doctor, accounts, slots] = await Promise.all([
    db
      .from("doctors")
      .select("id")
      .eq("id", doctorId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("compliance", "BLOCKED")
      .neq("verification", "Disputed")
      .maybeSingle(),
    db
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "doctor")
      .eq("affiliated_doctor_id", doctorId)
      .eq("is_active", true),
    db
      .from("doctor_availability")
      .select("starts_at,ends_at,timezone,kind")
      .eq("doctor_id", doctorId)
      .gt("ends_at", new Date().toISOString())
      .order("starts_at")
      .limit(200),
  ]);
  if (doctor.error || accounts.error || slots.error)
    return NextResponse.json(
      { error: "Availability could not be checked." },
      { status: 503 },
    );
  if (!doctor.data)
    return NextResponse.json(
      { error: "Specialist unavailable." },
      { status: 404 },
    );
  // Never expose a patient's identity, appointment ID or reason in a public calendar.
  const booked = await db
    .from("teleconsultations")
    .select("starts_at,duration_minutes")
    .eq("doctor_id", doctorId)
    .not("status", "in", "(completed,cancelled)")
    .gt("starts_at", new Date().toISOString())
    .or(`payment_status.eq.paid,payment_due_at.gt.${new Date().toISOString()}`)
    .limit(1000);
  if (booked.error)
    return NextResponse.json(
      { error: "Availability could not be checked." },
      { status: 503 },
    );
  return NextResponse.json(
    {
      onboarded: !!accounts.count,
      availability: slots.data,
      busy: booked.data,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
