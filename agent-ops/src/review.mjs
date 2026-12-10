import { caseDraftContext } from "./case-context.mjs";
import { value } from "./config.mjs";
import { currentActionContext } from "./actions.mjs";
import { careReply, routeEnquiry } from "./care-routing.mjs";
import { qualityCheck } from "./policy.mjs";
import { reviewAssessment } from "./review-adapter.mjs";

export async function reviewContext(db, action, config) {
  let recipient = null,
    question = null,
    canRefresh = false;
  const renewal = await reviewAssessment(db, action, config);
  try {
    if (action.kind === "case_reply") {
      const context = await caseDraftContext(db, action.payload);
      recipient = context.recipient;
      question = context.latest.message_text;
      canRefresh = true;
    } else if (action.kind === "email") {
      recipient = value(
        await db
          .from("agent_ops_contacts")
          .select(
            "name,organization,email,country,language,outreach_allowed,suppressed_at",
          )
          .eq("id", action.payload.contact_id)
          .maybeSingle(),
      );
    } else if (action.kind === "portal_notification") {
      recipient = value(
        await db
          .from("user_profiles")
          .select("full_name,email,role,country,timezone,is_active")
          .eq("id", action.payload.user_id)
          .maybeSingle(),
      );
    }
    await currentActionContext(db, action, config);
    const emailDisabled = action.kind === "email" && !config.emailEnabled;
    return {
      recipient,
      question,
      review: {
        can_approve: action.status === "proposed" && !emailDisabled && (!renewal || renewal.can_approve),
        can_refresh: false,
        code: emailDisabled ? "DELIVERY_DISABLED" : "CURRENT",
        message: emailDisabled
          ? "Email delivery is disabled. Configure the sender and campaign rules before approving."
          : "Current records checked. Read the recipient and complete draft before approving.",
        ...(renewal ? { basis_hash: renewal.basis_hash, renewal: action.review_state,
          changes: renewal.changes, facts: renewal.basis.material,
          linked: renewal.basis.linked, constraints: renewal.basis.constraints,
          approval_expires_at: action.review_expires_at } : {}),
      },
    };
  } catch (error) {
    if (
      !["ACTION_STALE", "RECORD_UNAVAILABLE", "QUALITY_BLOCKED"].includes(
        error.code,
      )
    )
      throw error;
    return {
      recipient,
      question,
      review: {
        can_approve: false,
        can_refresh:
          canRefresh &&
          error.code === "ACTION_STALE" &&
          action.status === "proposed",
        code: error.code,
        message: error.message,
        ...(renewal ? { basis_hash: renewal.basis_hash, renewal: action.review_state,
          changes: renewal.changes, facts: renewal.basis.material,
          linked: renewal.basis.linked, constraints: renewal.basis.constraints } : {}),
      },
    };
  }
}

export async function refreshedCaseDraft(db, action) {
  const { c, recipient, latest } = await caseDraftContext(db, action.payload);
  const [consult, quote] = await Promise.all([
    db
      .from("teleconsultations")
      .select("id,payment_status,workflow_state,starts_at")
      .eq("case_id", c.id)
      .order("created_at", { ascending: false })
      .limit(1),
    db
      .from("quotes")
      .select("id,status,is_verified")
      .eq("case_id", c.id)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const consultation = value(consult)[0] || null,
    currentQuote = value(quote)[0] || null;
  const routes = routeEnquiry(latest.message_text);
  const payload = {
    ...action.payload,
    language: "English",
    preferred_language:
      recipient.preferred_language || c.preferred_language || "English",
    routes,
    consultation_snapshot: consultation,
    quote_snapshot: currentQuote,
    body: careReply({ routes, consultation, quote: currentQuote }),
  };
  return { payload, quality: qualityCheck("case_reply", payload) };
}
