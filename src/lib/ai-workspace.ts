import { cache } from "react";
import { needsMfa } from "./request-security";
import { createHmac } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export const uuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
    value,
  );
export class AiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
/** Atomic per-account model budget; browser-history imports do not consume it. */
export async function checkAiRate(actorId: string) {
  const key = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "")
    .update("ai:" + actorId)
    .digest("hex");
  const { data, error } = await db.rpc("mb_allow_voice_search", { p_key: key });
  if (error)
    throw new AiError(
      "The assistant could not connect. Please try again.",
      503,
    );
  if (!data)
    throw new AiError(
      "Please wait a minute before sending another message.",
      429,
    );
}
import {deviceAllowed} from "./device-access";
export const getAiActor = cache(async () => {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) throw new AiError("Sign in to use your care assistant.", 401);
  const { data, error } = await db
    .from("user_profiles")
    .select(
      "id,full_name,role,is_active,country,country_code,phone,email,timezone,preferred_language,preferred_currency,affiliated_hospital_id,affiliated_doctor_id",
    )
    .eq("id", user.id)
    .maybeSingle();
  if (error)
    throw new AiError(
      "Your account could not be loaded. Please try again.",
      503,
    );
  if (data?.role === "driver") throw new AiError("Use your driver dashboard.", 403);
  if (!data?.is_active) throw new AiError("Your account is unavailable.", 401);
  const { data: claims } = await (await createClient()).auth.getClaims();
  if(claims?.claims?.sub!==user.id||!await deviceAllowed(user.id,claims?.claims?.session_id))throw new AiError("Sign in again.",403);
  const assurance = claims?.claims?.aal;
  if (
    needsMfa(data.role, assurance) ||
    (user.factors?.some((f) => f.status === "verified") && assurance !== "aal2")
  )
    throw new AiError(
      "Complete two-step verification at /profile/security.",
      403,
    );
  const grants = await db
    .from("staff_permissions")
    .select("hospital_id,capability,is_active")
    .eq("user_id", data.id)
    .eq("is_active", true);
  return { ...data, staff_capabilities: grants.data || [] };
});
export async function ownCase(actorId: string, caseId: unknown) {
  if (!uuid(caseId)) throw new AiError("Choose one of your cases.", 404);
  const { data, error } = await db
    .from("cases")
    .select(
      "id,case_number,patient_id,stage,condition_summary,target_specialty,budget_max_usd,preferred_cities,shortlisted_hospital_ids,preferred_language,visa_invitation_status,created_at",
    )
    .eq("id", caseId)
    .eq("patient_id", actorId)
    .maybeSingle();
  if (error) throw new AiError("Case unavailable.", 503);
  if (!data) throw new AiError("Case unavailable.", 404);
  return data;
}
export async function ownSession(actorId: string, id: unknown) {
  if (!uuid(id)) throw new AiError("Conversation unavailable.", 404);
  const { data, error } = await db
    .from("ai_sessions")
    .select("id,title,case_id,updated_at,busy_until,import_key")
    .eq("id", id)
    .eq("user_id", actorId)
    .maybeSingle();
  if (error) throw new AiError("Conversation unavailable.", 503);
  if (!data) throw new AiError("Conversation unavailable.", 404);
  if (data.case_id) await ownCase(actorId, data.case_id);
  return data;
}
export async function sessionMessages(actorId: string, id: string) {
  await ownSession(actorId, id);
  const { data, error } = await db
    .from("ai_messages")
    .select("id,role,content,cards,activity,created_at,source")
    .eq("session_id", id)
    .eq("user_id", actorId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new AiError("Messages could not be loaded.", 503);
  return (data || []).reverse();
}
/** Preserve conversation text, but re-check whether saved action cards are still actionable. */
export async function hydrateAiCards(actorId: string, messages: any[]) {
  const cards = messages.flatMap((m) =>
    Array.isArray(m.cards) ? m.cards : [],
  );
  const handoffs = [
    ...new Set(
      cards.filter((c) => c.type === "handoff" && uuid(c.id)).map((c) => c.id),
    ),
  ];
  const quotes = [
    ...new Set(
      cards.filter((c) => c.type === "quote" && uuid(c.id)).map((c) => c.id),
    ),
  ];
  const actionIds = cards.filter(c=>c.type==="patient_action" && uuid(c.id)).map(c=>c.id);
  const [h, q, actions] = await Promise.all([
    handoffs.length
      ? db
          .from("escalations")
          .select("id,status")
          .eq("patient_id", actorId)
          .in("id", handoffs)
      : Promise.resolve({ data: [], error: null }),
    quotes.length
      ? db
          .from("quotes")
          .select("id,status,is_verified,case:cases!inner(patient_id)")
          .eq("case.patient_id", actorId)
          .in("id", quotes)
          .in("status", ["sent", "accepted", "declined"])
      : Promise.resolve({ data: [], error: null }),
    actionIds.length ? db.from("ai_patient_actions").select("id,status,item_id")
      .eq("user_id",actorId).in("id",actionIds) : Promise.resolve({data:[],error:null}),
  ]);
  if (h.error || q.error)
    throw new AiError(
      "Current case actions could not be loaded. Please try again.",
      503,
    );
  return messages.map((m) => ({
    ...m,
    cards: (m.cards || []).map((c: any) => {
      if(c.type==="patient_action"){
        const saved=actions.data?.find(row=>row.id===c.id);
        return saved ? {...c,receipt:saved} : c;
      }
      if (c.type === "handoff") {
        const current = h.data?.find((row) => row.id === c.id);
        return { ...c, status: current?.status || "unavailable" };
      }
      if (c.type === "quote") {
        const current = q.data?.find((row) => row.id === c.id);
        return {
          ...c,
          status: current?.status || "unavailable",
          canAccept: current?.status === "sent" && current.is_verified === true,
        };
      }
      return c;
    }),
  }));
}
export async function aiContext(actorId: string) {
  const results = await Promise.all([
    db
      .from("cases")
      .select("id,case_number,stage,target_specialty")
      .eq("patient_id", actorId)
      .order("created_at", { ascending: false })
      .limit(30),
    db
      .from("escalations")
      .select("id,case_id,status,created_at")
      .eq("patient_id", actorId)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("recovery_checkins")
      .select("id,case_id,milestone_days,due_on,status")
      .eq("patient_id", actorId)
      .eq("status", "pending")
      .order("due_on")
      .limit(15),
  ]);
  if (results.some((r) => r.error))
    throw new AiError("Your care tasks could not be loaded.", 503);
  return {
    cases: results[0].data || [],
    escalations: results[1].data || [],
    checkins: results[2].data || [],
  };
}
export function safeAiReturn(value: unknown, fallback = "/patient/cases") {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(value) ||
    /^\/(?:login|signup|auth|api)(?:\/|\?|$)/.test(value)
  )
    return fallback;
  return value.slice(0, 1000);
}
