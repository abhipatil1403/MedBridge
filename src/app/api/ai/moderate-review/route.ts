import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { getActor, accessibleCase } from "@/lib/workflow";
import { supabaseAdmin } from "@/lib/supabase/admin";
async function handlePOST(request: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to submit feedback." },
      { status: 401 },
    );
  if (actor.role !== "patient")
    return NextResponse.json(
      { error: "Patient access required." },
      { status: 403 },
    );
  try {
    const b = await request.json();
    const text = (b.reviewText ?? b.review_text)?.trim();
    const rating = Number(b.rating);
    if (
      typeof text !== "string" ||
      text.length < 10 ||
      text.length > 10000 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    )
      throw Error("Enter your review and a rating from 1 to 5.");
    const c = await accessibleCase(b.caseId ?? b.case_id);
    if (
      !["8_in_treatment", "9_post_treatment_followup", "10_closed"].includes(
        c.stage,
      )
    )
      throw Error("You can review your care after treatment has started.");
    const { data: quote, error: quoteError } = await supabaseAdmin
      .from("quotes")
      .select("id,hospital_id,hospital:hospitals(name)")
      .eq("case_id", c.id)
      .eq("status", "accepted")
      .limit(1)
      .maybeSingle();
    if (quoteError || !quote)
      throw Error("An accepted hospital plan is required to review your care.");
    const metadata = {
      kind: "patient_feedback",
      quote_id: quote.id,
      case_id: c.id,
      case_number: c.case_number,
      hospital_id: quote.hospital_id,
      hospital_name: (quote.hospital as any)?.name,
      rating,
    };
    const { data: pending, error: pendingError } = await supabaseAdmin
      .from("compliance_reviews")
      .select("id")
      .eq("entity_type", "hospital")
      .eq("entity_id", quote.hospital_id)
      .eq("submitted_by", actor.id)
      .contains("submission_metadata", {
        kind: "patient_feedback",
        case_id: c.id,
      })
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();
    if (pendingError) throw pendingError;
    const payload = {
      entity_type: "hospital",
      entity_id: quote.hospital_id,
      review_reason: "Patient feedback",
      flagged_text: text,
      submitted_by: actor.id,
      status: "pending",
      submission_metadata: metadata,
    };
    const query = supabaseAdmin.from("compliance_reviews");
    const { data: review, error } = pending
      ? await query
          .update(payload)
          .eq("id", pending.id)
          .eq("status", "pending")
          .select("id")
          .single()
      : await query.insert(payload).select("id").single();
    if (error) throw error;
    const { data: reviewers, error: reviewersError } = await supabaseAdmin
      .from("user_profiles")
      .select("id,role")
      .in("role", ["admin", "compliance_reviewer"])
      .eq("is_active", true);
    if (!reviewersError && reviewers?.length)
      await supabaseAdmin.from("notifications").insert(
        reviewers.map((r) => ({
          user_id: r.id,
          title: "Patient feedback awaiting review",
          body: "A patient submitted feedback for " + c.case_number,
          link_url: r.role === "admin" ? "/admin/reviews" : "/compliance",
        })),
      );
    return NextResponse.json({
      success: true,
      reviewId: review.id,
      moderation: {
        approved: false,
        moderation_status: "PENDING_REVIEW",
        has_violations: false,
        violations: [],
        suggested_clean_text: null,
      },
    });
  } catch (e) {
    console.error(
      "Patient feedback persistence failed",
      (e as any)?.code || "validation",
    );
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Feedback was not saved." },
      { status: 400 },
    );
  }
}

export const POST = withAiSession(handlePOST);
