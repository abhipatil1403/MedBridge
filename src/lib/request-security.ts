import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { supabaseAdmin as db } from "./supabase/admin";

export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    (origin && origin !== req.nextUrl.origin) ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    throw Object.assign(Error("Open this form on MedBridge."), { status: 403 });
}
export async function limitRequest(key: string, limit = 30, window = 60) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw Error("Service unavailable.");
  const { data, error } = await db.rpc("mb_request_limit", {
    p_key: createHmac("sha256", secret).update(key).digest("hex"),
    p_limit: limit,
    p_window: window,
  });
  if (error)
    throw Object.assign(Error("Please try again later."), { status: 503 });
  if (!data)
    throw Object.assign(Error("Please wait a minute before trying again."), {
      status: 429,
    });
}
export function validWebhook(
  raw: string,
  signature: string | null,
  secret: string | undefined,
) {
  if (!secret || !signature?.match(/^sha256=[a-f0-9]{64}$/)) return false;
  return timingSafeEqual(
    Buffer.from(signature.slice(7), "hex"),
    createHmac("sha256", secret).update(raw).digest(),
  );
}
export const privilegedRoles = [
  "admin",
  "coordinator",
  "case_manager",
  "compliance_reviewer",
  "provider_owner",
  "doctor",
];
export function needsMfa(role: string, aal: unknown) {
  return (
    process.env.MEDBRIDGE_REQUIRE_STAFF_MFA === "true" &&
    privilegedRoles.includes(role) &&
    aal !== "aal2"
  );
}
