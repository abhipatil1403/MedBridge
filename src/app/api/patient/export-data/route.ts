import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getActor } from "@/lib/workflow";
import { loadPatientExport } from "@/lib/patient-data-export";
import { logAuditEvent } from "@/lib/audit";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const actor = await getActor();
    if (!actor)
      return NextResponse.json(
        { error: "Sign in to download your records." },
        { status: 401 },
      );
    if (actor.role !== "patient")
      return NextResponse.json(
        { error: "This export is available to patient accounts." },
        { status: 403 },
      );
    const data = await loadPatientExport(actor, supabaseAdmin);
    const extra = await Promise.all([
      supabaseAdmin
        .from("ai_sessions")
        .select("id,title,case_id,created_at,updated_at")
        .eq("user_id", actor.id),
      supabaseAdmin
        .from("ai_messages")
        .select("id,session_id,role,content,cards,activity,created_at")
        .eq("user_id", actor.id),
      supabaseAdmin
        .from("escalations")
        .select(
          "id,case_id,session_id,escalation_reason,ai_summary,chat_transcript,status,created_at,resolved_at",
        )
        .eq("patient_id", actor.id),
      supabaseAdmin
        .from("recovery_checkins")
        .select("*")
        .eq("patient_id", actor.id),
      supabaseAdmin
        .from("patient_vault_documents")
        .select(
          "id,file_name,label,group_name,tags,description,file_size,created_at",
        )
        .eq("owner_id", actor.id),
      supabaseAdmin
        .from("clinical_intakes")
        .select("*")
        .eq("owner_id", actor.id),
      supabaseAdmin
        .from("clinical_intake_versions")
        .select("version,snapshot,created_at")
        .eq("owner_id", actor.id),
      supabaseAdmin
        .from("caregiver_grants")
        .select(
          "id,caregiver_id,case_id,scope,expires_at,revoked_at,created_at",
        )
        .eq("patient_id", actor.id),
      supabaseAdmin
        .from("document_access_events")
        .select("document_id,case_id,action,actor_id,created_at")
        .eq("owner_id", actor.id),
      supabaseAdmin
        .from("workspace_items")
        .select("*")
        .eq("owner_id", actor.id),
      supabaseAdmin
        .from("care_entries")
        .select("id,category,source_id,author,recipient,details,created_at")
        .neq("category", "position")
        .or(`author.eq.${actor.id},recipient.eq.${actor.id}`),
      supabaseAdmin
        .from("mb_requests")
        .select("id,sender,receiver,source,kind,body,due,state,reply,created_at,changed_at")
        .or(`sender.eq.${actor.id},receiver.eq.${actor.id}`),
      supabaseAdmin
        .from("mb_work")
        .select("id,kind,source,author,recipient,hospital,label,note,state,due,created_at,decided_at")
        .in("kind", ["programme", "assessment"])
        .or(`author.eq.${actor.id},recipient.eq.${actor.id}`),
    ]);
    if (extra.some((r) => r.error))
      throw Error("Your assistant records could not be exported.");
    Object.assign(data, {
      ai_conversations: extra[0].data,
      assistant_messages: extra[1].data,
      care_team_requests: extra[2].data,
      recovery_checkins: extra[3].data,
      private_report_vault: extra[4].data,
      confirmed_patient_intake: extra[5].data,
      intake_versions: extra[6].data,
      family_access_grants: extra[7].data,
      report_access_history: extra[8].data,
      care_and_support_requests: extra[9].data,
      service_desk_entries: extra[10].data,
      task_inbox_requests: extra[11].data,
      rehabilitation_records: extra[12].data,
    });
    const caseIds = (data.medical_cases || []).map((c: any) => c.id);
    if (caseIds.length) {
      const journey = await supabaseAdmin
        .from("journey_events")
        .select("id,case_id,hospital_id,kind,note,occurs_at,estimated,actual,currency,created_at")
        .in("case_id", caseIds)
        .order("created_at", { ascending: false });
      if (journey.error)
        throw Error("Your care journey records could not be exported.");
      Object.assign(data, { journey_events: journey.data });
    }
    const workIds = (extra[9].data || []).map((w: any) => w.id);
    if (workIds.length) {
      const [events, feedback] = await Promise.all([
        supabaseAdmin
          .from("workspace_events")
          .select("item_id,from_status,to_status,note,created_at")
          .in("item_id", workIds),
        supabaseAdmin
          .from("booking_feedback")
          .select("order_id,listing_id,stars,created_at")
          .in("order_id", workIds),
      ]);
      if (events.error || feedback.error)
        throw Error("Your care request history could not be exported.");
      Object.assign(data, {
        care_request_history: events.data,
        booking_ratings: feedback.data,
      });
    }
    await logAuditEvent({
      actorId: actor.id,
      action: "dpdp_data_exported",
      entityType: "user_profile",
      entityId: actor.id,
      metadata: { cases_count: data.medical_cases.length },
    });
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="medbridge-records-${actor.id.slice(0, 8)}.json"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Your records could not be exported. Please try again." },
      { status: 503 },
    );
  }
}
