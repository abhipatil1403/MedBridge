import { workflowRpc } from "./workflow";
export async function queueProfileReview(
  actorId: string,
  entityType: "doctor" | "hospital",
  entityId: string,
  field: "professional_summary" | "qualifications" | "summary",
  text: string,
  reason: string,
  changes: Record<string, unknown> = {},
) {
  return workflowRpc("mb_role_action", {
    p_action: "queue_profile",
    p_actor: actorId,
    p_payload: { entityType, entityId, field, text, reason, changes },
  });
}
