import { supabaseAdmin as db } from "./supabase/admin";
import { getAiActor } from "./ai-workspace";
export const workSections = {
  care: "Care plan & next steps",
  support: "Support & resolutions",
  availability: "Availability",
  intake: "Patient intake",
  caregivers: "Family access",
  sharing: "Report sharing history",
  credentials: "Provider credentials",
  finance: "Payments & obligations",
  services: "Service bookings",
  operations: "Exceptions & performance",
  privacy: "Privacy requests",
  team: "Hospital team permissions",
} as const;
export type WorkSection = keyof typeof workSections;
export const operationsRoles = ["admin", "coordinator", "case_manager"];
export const sectionKinds: Partial<Record<WorkSection, string[]>> = {
  care: ["task", "reschedule", "aftercare", "opinion"],
  support: ["ticket"],
  credentials: ["credential"],
  finance: ["obligation"],
  services: ["partner_order"],
  privacy: ["privacy"],
};
export async function readinessActor(section: string) {
  if (!Object.hasOwn(workSections, section))
    throw Error("Workspace not found.");
  const a = await getAiActor();
  if (section === "services" && !["patient","local_partner",...operationsRoles].includes(a.role))
    throw Object.assign(Error("Service booking access required."), {status:403});
  if (section === "operations" && !operationsRoles.includes(a.role))
    throw Object.assign(Error("Operations access required."), { status: 403 });
  if (section === "team" && !["admin", "provider_owner"].includes(a.role))
    throw Object.assign(Error("Hospital administrator access required."), {
      status: 403,
    });
  if (
    section === "availability" &&
    !["admin", "doctor", "provider_owner"].includes(a.role)
  )
    throw Object.assign(Error("Specialist scheduling access required."), {
      status: 403,
    });
  if (
    section === "credentials" &&
    !["admin", "doctor", "provider_owner", "compliance_reviewer"].includes(
      a.role,
    )
  )
    throw Object.assign(Error("Credential access required."), { status: 403 });
  if (
    section === "privacy" &&
    !["admin", "patient", "compliance_reviewer"].includes(a.role)
  )
    throw Object.assign(Error("Privacy access required."), { status: 403 });
  return a;
}
export async function scopeItems(a: any, section: WorkSection, page = 0) {
  let q = db.from("workspace_items").select("*", { count: "exact" });
  const kinds = sectionKinds[section];
  if (kinds) q = q.in("kind", kinds);
  if (section === "services" && a.role === "patient") q=q.eq("owner_id",a.id);
  else if (a.role === "admin") {
    /* full operational scope */
  } else if (operationsRoles.includes(a.role)) q = q.neq("kind", "credential");
  else if (a.role === "compliance_reviewer")
    q = q.in("kind", ["privacy", "credential"]);
  else if (
    a.role === "provider_owner" &&
    a.affiliated_hospital_id &&
    !["support", "privacy"].includes(section)
  )
    q = q
      .or(
        `owner_id.eq.${a.id},assignee_id.eq.${a.id},hospital_id.eq.${a.affiliated_hospital_id}`,
      )
      .neq("kind", "privacy");
  else if (
    a.role === "doctor" &&
    !["support", "finance", "privacy"].includes(section)
  ) {
    const linked = await db
      .from("teleconsultations")
      .select("id")
      .eq("doctor_id", a.affiliated_doctor_id)
      .limit(1000);
    if (linked.error) throw Error("Appointments unavailable.");
    q = q
      .or(
        `owner_id.eq.${a.id},assignee_id.eq.${a.id}${linked.data.length ? `,consultation_id.in.(${linked.data.map((r) => r.id).join(",")})` : ""}`,
      )
      .not("kind", "in", "(privacy,obligation,ticket)");
  } else if (a.role === "local_partner" && section === "services") {
    const b = await db
      .from("partner_businesses")
      .select("id")
      .eq("owner_id", a.id);
    if (b.error) throw Error("Businesses unavailable.");
    q = q.or(
      `owner_id.eq.${a.id}${b.data.length ? `,business_id.in.(${b.data.map((r) => r.id).join(",")})` : ""}`,
    );
  } else q = q.or(`owner_id.eq.${a.id},assignee_id.eq.${a.id}`);
  const r = await q
    .order("updated_at", { ascending: false })
    .range(page * 30, page * 30 + 29);
  if (r.error)
    throw Error(
      "Workspace data is unavailable. Check the readiness migration.",
    );
  return { items: r.data || [], count: r.count || 0 };
}
export async function ownIntake(a: any, ownerId: string) {
  if (ownerId !== a.id) {
    const cs = await db
      .from("cases")
      .select("id,shortlisted_hospital_ids")
      .eq("patient_id", ownerId)
      .limit(1000);
    if (cs.error) throw Error("Patient access could not be checked.");
    let allowed = operationsRoles.includes(a.role);
    if (a.role === "provider_owner")
      allowed = cs.data.some((c) =>
        c.shortlisted_hospital_ids?.includes(a.affiliated_hospital_id),
      );
    if (a.role === "doctor") {
      const c = await db
        .from("teleconsultations")
        .select("id")
        .eq("patient_id", ownerId)
        .eq("doctor_id", a.affiliated_doctor_id)
        .neq("status", "cancelled")
        .limit(1);
      allowed = !!c.data?.length;
    }
    if (!allowed)
      throw Object.assign(Error("Patient intake access required."), {
        status: 403,
      });
  }
  return ownerId;
}
export async function itemAccess(a: any, id: string) {
  const r = await db.from("workspace_items").select("*").eq("id", id).single();
  if (r.error) throw Error("Request unavailable.");
  const check = await db.rpc("mb_workspace_readable", {
    p_actor: a.id,
    w: r.data,
  });
  if (check.error || !check.data)
    throw Object.assign(Error("Request unavailable."), { status: 404 });
  return r.data;
}
