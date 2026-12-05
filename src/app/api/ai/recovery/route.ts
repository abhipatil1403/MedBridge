import { NextRequest, NextResponse } from "next/server";
import { getAiActor, ownCase, AiError, uuid } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { validateLabValues, measurementChanges } from "@/lib/recovery-policy";
const failure = (e: unknown) =>
  NextResponse.json(
    {
      error: e instanceof Error ? e.message : "Recovery check-in unavailable.",
    },
    { status: e instanceof AiError ? e.status : 400 },
  );
export async function GET(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      caseId = req.nextUrl.searchParams.get("caseId");
    await ownCase(actor.id, caseId);
    const { data, error } = await db
      .from("recovery_checkins")
      .select("*")
      .eq("patient_id", actor.id)
      .eq("case_id", caseId!)
      .order("milestone_days");
    if (error)
      throw new AiError("Your recovery schedule could not be loaded.", 503);
    return NextResponse.json(
      { checkins: data || [] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const actor = await getAiActor(),
      b = await req.json();
    if (actor.role !== "patient")
      throw new AiError("Patient access required.", 403);
    if (b.action === "schedule") {
      await ownCase(actor.id, b.caseId);
      if (typeof b.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.date))
        throw new AiError("Enter your treatment date.");
      const r = await db.rpc("mb_recovery_schedule", {
        p_actor: actor.id,
        p_case: b.caseId,
        p_date: b.date,
      });
      if (r.error) throw new AiError(r.error.message);
      return NextResponse.json({ success: true });
    }
    if (
      !uuid(b.id) ||
      typeof b.notes !== "string" ||
      !b.notes.trim() ||
      b.notes.length > 6000
    )
      throw new AiError("Choose a check-in and describe how you are feeling.");
    const current = await db
      .from("recovery_checkins")
      .select("id,case_id")
      .eq("id", b.id)
      .eq("patient_id", actor.id)
      .maybeSingle();
    if (current.error || !current.data)
      throw new AiError("Check-in unavailable.", 404);
    const labs = validateLabValues(b.labValues || []);
    const previous = await db
      .from("recovery_checkins")
      .select("lab_values")
      .eq("patient_id", actor.id)
      .eq("case_id", current.data.case_id)
      .neq("status", "pending")
      .neq("id", b.id)
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (previous.error)
      throw new AiError("Earlier check-ins could not be loaded.", 503);
    const changes = measurementChanges(previous.data?.lab_values || [], labs),
      review =
        [
          ...(b.requestReview === true
            ? ["Patient requested clinician review."]
            : []),
          ...changes,
        ].join("\n") || null;
    const saved = await db.rpc("mb_recovery_submit", {
      p_actor: actor.id,
      p_checkin: b.id,
      p_notes: b.notes.trim(),
      p_labs: labs,
      p_review: review,
    });
    if (saved.error)
      throw new AiError("The check-in was not saved. Please try again.", 503);
    return NextResponse.json({ ...saved.data, reviewReason: review });
  } catch (e) {
    return failure(e);
  }
}
