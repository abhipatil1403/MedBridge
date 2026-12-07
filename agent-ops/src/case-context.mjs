import { value } from "./config.mjs";
import { plainError } from "./policy.mjs";

export async function caseDraftContext(db, payload) {
  const c = value(
    await db
      .from("cases")
      .select(
        "id,patient_id,case_number,preferred_language,stage,emergency_flagged",
      )
      .eq("id", payload.case_id)
      .maybeSingle(),
  );
  if (!c)
    throw plainError(
      "RECORD_UNAVAILABLE",
      "This case no longer exists. Reject this draft; it cannot be delivered.",
    );
  const recipient = value(
    await db
      .from("user_profiles")
      .select("full_name,country,timezone,preferred_language,is_active")
      .eq("id", c.patient_id)
      .maybeSingle(),
  );
  if (!recipient?.is_active)
    throw plainError(
      "RECORD_UNAVAILABLE",
      "This patient's account is unavailable. This draft cannot be delivered.",
    );
  const latest = value(
    await db
      .from("case_messages")
      .select("id,sender_type,message_text,emergency_triggered")
      .eq("case_id", c.id)
      .neq("sender_type", "system")
      .order("created_at", { ascending: false })
      .limit(1),
  )[0];
  if (
    c.stage === "10_closed" ||
    !latest ||
    latest.sender_type !== "patient" ||
    latest.id !== payload.message_id
  )
    throw plainError(
      "ACTION_STALE",
      "This conversation has moved on or the case is closed. Reject this draft and review the current case instead.",
    );
  if (c.emergency_flagged || latest.emergency_triggered)
    throw plainError(
      "ACTION_STALE",
      "This question requires direct human review. An agent reply cannot be approved.",
    );
  return { c, recipient: { ...recipient, case_number: c.case_number }, latest };
}
