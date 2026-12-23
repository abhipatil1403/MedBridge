import {deviceAllowed} from "./device-access";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { needsMfa } from "./request-security";

export const GUEST_COOKIE = "medbridge_guest_session";
// Deduplicate identity/profile reads within one server render, never across users.
export const getActor = cache(async function getActor() {
  const store = await cookies();
  const client = await createClient();
  const { data: claimsData } = await client.auth.getClaims();
  const allowDemo =
    process.env.NODE_ENV !== "production" &&
    process.env.MEDBRIDGE_ENABLE_DEMO_AUTH === "true";
  const id =
    claimsData?.claims?.sub ||
    (allowDemo ? store.get("medbridge_user_id")?.value : undefined);
  if (!id) return null;
  const { data, error } = await supabaseAdmin
    .from("user_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  const verifiedUser =
    claimsData?.claims?.aal !== "aal2"
      ? (await client.auth.getUser()).data.user
      : null;
  if (
    data &&
    (needsMfa(data.role, claimsData?.claims?.aal) ||
      (verifiedUser?.factors?.some((f) => f.status === "verified") &&
        claimsData?.claims?.aal !== "aal2"))
  )
    throw Object.assign(
      Error("Complete two-step verification at /profile/security."),
      { status: 403 },
    );
  if(data?.is_active&&claimsData?.claims?.sub&&!await deviceAllowed(id,claimsData.claims.session_id))return null;
  return data;
});
export async function requireRole(roles: string[]) {
  const actor = await getActor();
  if (!actor || !actor.is_active || !roles.includes(actor.role))
    throw new Error("Unauthorized");
  return actor;
}
export async function patientScope() {
  const actor = await getActor();
  if (actor && !actor.is_active) throw new Error("Unauthorized");
  if (actor?.role === "patient")
    return { patientId: actor.id, guestToken: null };
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token))
    return { patientId: null, guestToken: token };
  throw new Error("Unauthorized");
}
export async function accessibleCase(caseId: string) {
  const actor = await getActor();
  if (actor && !actor.is_active) throw new Error("Unauthorized");
  let query = supabaseAdmin.from("cases").select("*").eq("id", caseId);
  if (actor && !actor.is_active) throw new Error("Unauthorized");
  if (actor?.role === "patient") query = query.eq("patient_id", actor.id);
  else if (
    !actor ||
    !["coordinator", "case_manager", "admin", "provider_owner"].includes(
      actor.role,
    )
  ) {
    const { guestToken } = await patientScope();
    query = query.eq("guest_session_token", guestToken!);
  }
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Case not found");
  if (
    actor?.role === "provider_owner" &&
    !data.shortlisted_hospital_ids?.includes(actor.affiliated_hospital_id)
  )
    throw new Error("Unauthorized");
  return data;
}
export async function resolveInquiryPatient(input: {
  name?: string;
  email?: string;
  phone?: string;
  country?: string;
}) {
  const actor = await getActor();
  if (actor && !actor.is_active) throw new Error("Unauthorized");
  if (actor?.role === "patient")
    return { id: actor.id, guestToken: null, profile: null };
  const store = await cookies();
  const token = store.get(GUEST_COOKIE)?.value;
  if (token && !actor) {
    const { data } = await supabaseAdmin
      .from("cases")
      .select("patient_id")
      .eq("guest_session_token", token)
      .limit(1)
      .maybeSingle();
    if (data) return { id: data.patient_id, guestToken: token, profile: null };
  }
  if (
    !input.name?.trim() ||
    !input.email?.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) ||
    !input.phone?.trim()
  )
    throw new Error("Name, email and phone are required");
  const { data: existing } = await supabaseAdmin
    .from("user_profiles")
    .select("id,role")
    .eq("email", input.email.trim().toLowerCase())
    .maybeSingle();
  if (existing) {
    if (
      existing.role === "patient" &&
      actor &&
      ["coordinator", "case_manager", "admin"].includes(actor.role)
    )
      return { id: existing.id, guestToken: null, profile: null };
    throw new Error("Please sign in to use this email address");
  }
  const guestToken = Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  return {
    id: crypto.randomUUID(),
    guestToken,
    profile: {
      full_name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      country: input.country || null,
    },
  };
}
export async function setGuestSession(token: string | null) {
  if (token)
    (await cookies()).set(GUEST_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
}
export async function workflowRpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await supabaseAdmin.rpc(name, args);
  if (error)
    throw new Error(
      error.code === "PGRST202"
        ? "Workflow migration required: apply supabase/migrations/202612030001_realtime_workflow.sql"
        : error.message,
    );
  return withoutGuestTokens(data);
}
export async function storeReport(
  caseId: string,
  patientId: string,
  file: File,
) {
  if (file.size > 20 * 1024 * 1024)
    throw new Error("Reports must be under 20 MB");
  const path = `cases/${caseId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabaseAdmin.storage
    .from("case-vault")
    .upload(path, file, {
      contentType: file.type || "application/octet-stream",
    });
  if (error) throw error;
  const { scanReport } = await import("./report-safety");
  await scanReport("case-vault", path, file.name);
  const { data, error: dbError } = await supabaseAdmin
    .from("case_documents")
    .insert({
      case_id: caseId,
      uploaded_by: patientId,
      doc_category: "medical_report",
      file_name: file.name,
      storage_path: path,
      is_medical_sensitive: true,
    })
    .select("*")
    .single();
  if (dbError) {
    await supabaseAdmin.storage.from("case-vault").remove([path]);
    throw dbError;
  }
  return data;
}

export function withoutGuestTokens<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (key, v) =>
      key === "guest_session_token" ? undefined : v,
    ),
  );
}
