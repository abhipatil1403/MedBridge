import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { inquiryMatch } from "@/lib/inquiry-match";
import { sameOrigin } from "@/lib/request-security";
async function handlePOST(req: NextRequest) {
  try {
    sameOrigin(req);
    const input = await req.json();
    const r = await db
      .from("cases")
      .select(
        "id,case_number,stage,patient:user_profiles!cases_patient_id_fkey(full_name,email,phone)",
      )
      .neq("stage", "10_closed")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (r.error) throw Error("Cases unavailable.");
    const matches = (r.data || [])
      .filter((c) => c.id !== input.current_case_id)
      .map((c) => {
        const p: any = c.patient;
        return {
          ...inquiryMatch(input, {
            name: p?.full_name,
            email: p?.email,
            phone: p?.phone,
          }),
          id: c.id,
          case_number: c.case_number,
        };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    return NextResponse.json(
      {
        success: true,
        is_duplicate: matches.some((m) => m.score >= 90),
        confidence_score: matches[0]?.score || 0,
        matching_cases: matches,
        matched_case_ids: matches.map((m) => m.id),
        matched_case_numbers: matches.map((m) => m.case_number),
        recommendation:
          "Review identity and care episode before any merge. No records were merged.",
        recommended_action: matches.length
          ? "FLAG_FOR_COORDINATOR_REVIEW"
          : "KEEP_SEPARATE",
        analyzed_cases_count: r.data.length,
        truncated: r.data.length === 1000,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: Number((e as any)?.status) || 400 },
    );
  }
}
export const POST = withAiSession(handlePOST, [
  "coordinator",
  "case_manager",
  "admin",
]);
