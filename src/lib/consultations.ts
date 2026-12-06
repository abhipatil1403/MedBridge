import { getAiActor } from "./ai-workspace";
import { supabaseAdmin as db } from "./supabase/admin";
import {
  ConsultationError,
  consultationOrigin,
  consultUuid,
  mayReadConsultation,
  mayManageConsultation,
  mayReadClinicalDetails,
} from "./consultation-policy";
import { NextResponse } from "next/server";
export { db };
export async function consultationActor() {
  return await getAiActor();
}
export async function readConsultation(actor: any, id: unknown) {
  if (!consultUuid(id))
    throw new ConsultationError("Appointment unavailable.", 404);
  const { data, error } = await db
    .from("teleconsultations")
    .select(
      "*,patient:user_profiles!patient_id(id,full_name,email,phone,country,timezone),doctor:doctors(id,full_name,specialty,primary_hospital_id),hospital:hospitals(id,name),case:cases(id,case_number,documents:case_documents(id,file_name,created_at))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error)
    throw new ConsultationError("Appointments could not be loaded.", 503);
  if (!data || !mayReadConsultation(actor, data))
    throw new ConsultationError("Appointment unavailable.", 404);
  return {
    ...data,
    clinical_details_allowed: mayReadClinicalDetails(actor, data),
    ...(!mayReadClinicalDetails(actor, data)
      ? {
          patient_questions: null,
          doctor_summary_notes: null,
          case: data.case
            ? { id: data.case.id, case_number: data.case.case_number }
            : null,
        }
      : {}),
    patient: data.patient
      ? {
          ...data.patient,
          account_holder_name: data.patient.full_name,
          full_name: data.patient_subject_name || data.patient.full_name,
        }
      : data.patient,
  };
}
export async function consultationList(actor: any, caseId?: string) {
  let query = db
    .from("teleconsultations")
    .select(
      "*,patient:user_profiles!patient_id(id,full_name,email,phone,country,timezone),doctor:doctors(id,full_name,specialty),hospital:hospitals(id,name),case:cases(id,case_number)",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (actor.role === "patient") query = query.eq("patient_id", actor.id);
  else if (actor.role === "doctor" && actor.affiliated_doctor_id)
    query = query.eq("doctor_id", actor.affiliated_doctor_id);
  else if (actor.role === "provider_owner" && actor.affiliated_hospital_id)
    query = query.eq("hospital_id", actor.affiliated_hospital_id);
  else if (!["admin", "coordinator", "case_manager"].includes(actor.role))
    return [];
  if (caseId) {
    if (!consultUuid(caseId))
      throw new ConsultationError("Case unavailable.", 404);
    query = query.eq("case_id", caseId);
  }
  const { data, error } = await query;
  if (error)
    throw new ConsultationError("Appointments could not be loaded.", 503);
  return (data || []).map((c) => ({
    ...c,
    clinical_details_allowed: mayReadClinicalDetails(actor, c),
    ...(!mayReadClinicalDetails(actor, c)
      ? { patient_questions: null, doctor_summary_notes: null }
      : {}),
    patient: c.patient
      ? {
          ...c.patient,
          account_holder_name: c.patient.full_name,
          full_name: c.patient_subject_name || c.patient.full_name,
        }
      : c.patient,
  }));
}
export function consultFailure(e: unknown) {
  return NextResponse.json(
    {
      error:
        e instanceof Error
          ? e.message
          : "The appointment could not be updated.",
    },
    { status: Number((e as any)?.status) || 400 },
  );
}
export function baseUrl() {
  return consultationOrigin(
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NODE_ENV === "production",
  );
}
export async function consultAction(actor: any, action: string, payload: any) {
  const { data, error } = await db.rpc("mb_consult_action", {
    p_actor: actor.id,
    p_action: action,
    p_payload: payload,
  });
  if (error) throw new ConsultationError(error.message);
  return data;
}
export function requireManager(actor: any, c: any) {
  if (
    !mayManageConsultation(actor, c) &&
    !(actor.staff_capabilities || []).some(
      (g: any) =>
        g.hospital_id === c.hospital_id &&
        g.capability === "billing" &&
        g.is_active,
    )
  )
    throw new ConsultationError(
      "Only the assigned specialist or hospital can manage this appointment.",
      403,
    );
}
