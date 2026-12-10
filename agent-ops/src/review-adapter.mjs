import { value } from "./config.mjs";
import { plainError } from "./policy.mjs";

export function reviewConflict(error) {
  return error?.code === "P0001" && /review|evidence|draft changed|approval|recipient|conversation|paused/i.test(error.message || "");
}
export async function reviewAssessment(db, action, config) {
  if (!config.reviewRenewal) return null;
  const result = await db.rpc("mb_agent_review_assess", { p_id: action.id });
  if (["PGRST202", "42883", "42703"].includes(result.error?.code))
    throw plainError("REVIEW_MIGRATION_REQUIRED", "Apply the dependency-aware review renewal migration before reviewing or executing actions.");
  const assessment = value(result);
  if (!assessment?.basis_hash || !assessment.action || !assessment.basis)
    throw plainError("REVIEW_UNAVAILABLE", "Current review evidence could not be verified. No action was approved or sent.");
  Object.assign(action, assessment.action);
  return assessment;
}
export async function assertReviewCurrent(db, action, config) {
  const requiresApproval = ["approved", "executing"].includes(action.status);
  const assessment = await reviewAssessment(db, action, config);
  if (assessment && (assessment.blocked || assessment.regenerate || (requiresApproval && !assessment.approval_current)))
    throw plainError("ACTION_STALE", assessment.message);
  return assessment;
}
export async function reviewHealth(db) {
  const result = await db.rpc("mb_agent_review_health");
  if (result.error) return { available: false, version: null, message: "Apply migration 202612100001_dependency_aware_review_renewal.sql and restart dashboard/worker." };
  return { available: result.data?.version === 1, ...result.data };
}
