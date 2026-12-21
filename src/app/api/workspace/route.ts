import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import {
  readinessActor,
  scopeItems,
  operationsRoles,
  ownIntake,
  itemAccess,
  sectionKinds,
  type WorkSection,
} from "@/lib/readiness";
import { sameOrigin, limitRequest } from "@/lib/request-security";
import { consultUuid } from "@/lib/consultation-policy";
import { validTimezone } from "@/lib/geography";
const json = (b: unknown, status = 200) =>
  NextResponse.json(b, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (e: unknown) =>
  json(
    { error: e instanceof Error ? e.message : "Workspace unavailable." },
    Number((e as any)?.status) || 400,
  );
const check = (r: any) => {
  if (r.error)
    throw Error(
      r.error.code === "P0001"
        ? r.error.message
        : "The record could not be saved or loaded.",
    );
  return r.data;
};
const text = (v: unknown, max = 6000) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
export async function GET(req: NextRequest) {
  try {
    const section = (req.nextUrl.searchParams.get("section") ||
      "care") as WorkSection;
    const a = await readinessActor(section),
      page = Math.max(
        0,
        Math.min(10000, Number(req.nextUrl.searchParams.get("page")) || 0),
      );
    const id = req.nextUrl.searchParams.get("item");
    if (id) {
      if (!consultUuid(id)) throw Error("Request unavailable.");
      const item = await itemAccess(a, id);
      const events = check(
        await db
          .from("workspace_events")
          .select("id,note,from_status,to_status,created_at,actor_id")
          .eq("item_id", id)
          .order("version"),
      );
      return json({ item, events });
    }
    let result: any =
      sectionKinds[section] || section === "operations"
        ? await scopeItems(a, section, page)
        : { items: [], count: 0 };
    if (section === "intake") {
      const owner = await ownIntake(
        a,
        req.nextUrl.searchParams.get("patientId") || a.id,
      );
      result.intake = check(
        await db
          .from("clinical_intakes")
          .select("*")
          .eq("owner_id", owner)
          .maybeSingle(),
      );
    }
    if (section === "services" && result.items.length) {
      if(a.role==="patient") {
        const completed=result.items.filter((w:any)=>w.owner_id===a.id&&w.status==="completed").map((w:any)=>w.id);
        result.rated=completed.length?check(await db.from("booking_feedback").select("order_id").in("order_id",completed)).map((r:any)=>r.order_id):[];
      }
      const owners = [...new Set(result.items.map((w: any) => w.owner_id))];
      result.contacts = check(
        await db
          .from("user_profiles")
          .select("id,full_name,email,phone")
          .in("id", owners),
      );
    }
    if (section === "caregivers") {
      result.grants = check(
        await db
          .from("caregiver_grants")
          .select(
            "id,patient_id,caregiver_id,case_id,scope,expires_at,revoked_at,recovery_entry",
          )
          .or(`patient_id.eq.${a.id},caregiver_id.eq.${a.id}`),
      );
      const people = [
        ...new Set(
          result.grants.flatMap((g: any) => [g.patient_id, g.caregiver_id]),
        ),
      ];
      result.people = people.length
        ? check(
            await db
              .from("user_profiles")
              .select("id,full_name")
              .in("id", people),
          )
        : [];
    }
    if (section === "sharing") {
      result.events = check(
        await db
          .from("document_access_events")
          .select("id,document_id,case_id,action,created_at,actor_id")
          .eq("owner_id", a.id)
          .order("created_at", { ascending: false })
          .range(page * 30, page * 30 + 29),
      );
    }
    if (["availability", "credentials"].includes(section)) {
      let q = db
        .from("doctors")
        .select("id,full_name,primary_hospital_id")
        .eq("is_active", true)
        .is("deleted_at", null);
      if (a.role === "doctor") q = q.eq("id", a.affiliated_doctor_id);
      if (a.role === "provider_owner")
        q = q.eq("primary_hospital_id", a.affiliated_hospital_id);
      result.doctors = check(await q.order("full_name").limit(500));
      if (section === "availability")
        result.availability = result.doctors.length
          ? check(
              await db
                .from("doctor_availability")
                .select("*")
                .in(
                  "doctor_id",
                  result.doctors.map((d: any) => d.id),
                )
                .gte("ends_at", new Date().toISOString())
                .order("starts_at")
                .limit(1000),
            )
          : [];
    }
    if (section === "team") {
      let q = db
        .from("user_profiles")
        .select("id,full_name,role,affiliated_hospital_id,is_active")
        .in("role", ["doctor", "provider_owner", "coordinator", "case_manager"])
        .eq("is_active", true);
      let grants = db.from("staff_permissions").select("*");
      if (a.role !== "admin") {
        q = q.eq("affiliated_hospital_id", a.affiliated_hospital_id);
        grants = grants.eq("hospital_id", a.affiliated_hospital_id);
      }
      result.staff = check(await q.limit(500));
      result.permissions = check(await grants.limit(1000));
    }
    if (operationsRoles.includes(a.role) || a.role === "compliance_reviewer")
      result.staff = check(
        await db
          .from("user_profiles")
          .select("id,full_name,role")
          .in("role", [
            "admin",
            "coordinator",
            "case_manager",
            "compliance_reviewer",
            "doctor",
            "provider_owner",
          ])
          .eq("is_active", true)
          .order("full_name")
          .limit(500),
      );
    let cases = db
      .from("cases")
      .select(
        "id,case_number,patient_id,stage,target_specialty,assigned_coordinator_id,shortlisted_hospital_ids",
      )
      .order("created_at", { ascending: false })
      .limit(500);
    if (a.role === "patient") cases = cases.eq("patient_id", a.id);
    else if (a.role === "provider_owner")
      cases = cases.contains("shortlisted_hospital_ids", [
        a.affiliated_hospital_id,
      ]);
    else if (!operationsRoles.includes(a.role))
      cases = cases.eq("patient_id", a.id);
    result.cases = check(await cases);
    if (section === "finance") {
      let q = db
        .from("consultation_payments")
        .select(
          "id,consultation_id,amount,currency,status,captured_at,refund_id,patient_id",
        )
        .order("created_at", { ascending: false })
        .range(page * 30, page * 30 + 29);
      if (!operationsRoles.includes(a.role)) q = q.eq("patient_id", a.id);
      result.payments = check(await q);
    }
    if (section === "operations") {
      const overdue = check(
        await db
          .from("workspace_items")
          .select("id,title,kind,status,due_at,assignee_id")
          .lt("due_at", new Date().toISOString())
          .not(
            "status",
            "in",
            "(completed,cancelled,closed,resolved,rejected,verified,settled,accepted)",
          )
          .limit(500),
      );
      const unlinked = check(
        await db
          .from("whatsapp_inbound_events")
          .select("event_id,phone,message,created_at,status")
          .eq("status", "unlinked")
          .order("created_at", { ascending: false })
          .limit(50),
      );
      const mails = await db
        .from("consultation_email_queue")
        .select("status", { count: "exact", head: true })
        .in("status", ["failed", "unknown"]);
      result.emailExceptions = check(
        await db
          .from("consultation_email_queue")
          .select("id,event,status,attempts,created_at:due_at")
          .in("status", ["failed", "unknown"])
          .limit(100),
      );
      const unassigned = await db
        .from("cases")
        .select("id", { count: "exact", head: true })
        .is("assigned_coordinator_id", null)
        .neq("stage", "10_closed");
      const feedback = check(
        await db
          .from("ai_answer_feedback")
          .select("id,rating,comment,created_at")
          .neq("rating", "helpful")
          .order("created_at", { ascending: false })
          .limit(50),
      );
      const metrics = check(await db.rpc("mb_readiness_metrics"));
      result = {
        ...result,
        overdue,
        unlinked,
        feedback,
        metrics,
        failedEmails: mails.count || 0,
        unassignedCases: unassigned.count || 0,
      };
    }
    return json(result);
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    if (Number(req.headers.get("content-length")) > 40000)
      throw Error("Please shorten this request.");
    const b = await req.json(),
      section = (b.section || "care") as WorkSection,
      a = await readinessActor(section);
    await limitRequest("workspace:" + a.id);
    if (b.action === "resolve-email") {
      if (
        a.role !== "admin" ||
        !["sent", "pending", "skipped"].includes(b.status) ||
        text(b.note, 1000).length < 10
      )
        throw Error(
          "An administrator must verify delivery and record a reason.",
        );
      const r = await db
        .from("consultation_email_queue")
        .update({
          status: b.status,
          lease_until: null,
          due_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", b.id)
        .in("status", ["failed", "unknown"])
        .select("id")
        .single();
      check(r);
      check(
        await db.from("audit_logs").insert({
          actor_id: a.id,
          action: "consultation_email_reviewed",
          entity_type: "consultation_email_queue",
          entity_id: b.id,
          metadata: { status: b.status, note: text(b.note, 1000) },
        }),
      );
      return json({ saved: true });
    }
    if (b.action === "intake") {
      if (a.role !== "patient")
        throw Error("Only the patient may confirm their intake.");
      if (b.confirmed !== true || !text(b.patientName, 160))
        throw Error("Confirm your patient details are accurate.");
      if (
        b.dateOfBirth &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(b.dateOfBirth) ||
          new Date(b.dateOfBirth) > new Date() ||
          new Date(b.dateOfBirth) < new Date("1900-01-01"))
      )
        throw Error("Choose a valid date of birth.");
      check(
        await db.from("clinical_intakes").upsert({
          owner_id: a.id,
          patient_name: text(b.patientName, 160),
          date_of_birth: b.dateOfBirth || null,
          allergies: text(b.allergies, 1500),
          medications: text(b.medications, 2000),
          medical_history: text(b.history, 4000),
          emergency_contact: text(b.emergencyContact, 300),
          confirmed_at: new Date().toISOString(),
          guardian_name: text(b.guardianName, 160),
          guardian_relationship: text(b.guardianRelationship, 80),
          guardian_confirmed: b.guardianConfirmed === true,
        }),
      );
      return json({ saved: true });
    }
    if (b.action === "availability" || b.action === "remove-availability") {
      if (section !== "availability" || !consultUuid(b.doctorId))
        throw Error("Choose a specialist.");
      const d = check(
        await db
          .from("doctors")
          .select("id,primary_hospital_id")
          .eq("id", b.doctorId)
          .single(),
      );
      if (!(
        a.role === "admin" ||
        (a.role === "doctor" && a.affiliated_doctor_id === d.id) ||
        (a.role === "provider_owner" &&
          a.affiliated_hospital_id === d.primary_hospital_id)
      ))
        throw Error("Specialist scheduling access required.");
      const r = await db.rpc("mb_availability_action", {
        p_actor: a.id,
        p_payload: b,
      });
      check(r);
      return json({ saved: true });
    }
    if (b.action === "delegate") {
      if (
        a.role !== "patient" ||
        !consultUuid(b.caseId) ||
        !["progress", "reports"].includes(b.scope)
      )
        throw Error("Choose your case and an access scope.");
      const c = check(
        await db
          .from("cases")
          .select("id")
          .eq("id", b.caseId)
          .eq("patient_id", a.id)
          .single(),
      );
      // Verify by exact email; reveal no directory details to the patient.
      const caregiver = check(
        await db
          .from("user_profiles")
          .select("id")
          .eq("email", text(b.email, 254).toLowerCase())
          .eq("is_active", true)
          .eq("role", "patient")
          .maybeSingle(),
      );
      if (!caregiver || caregiver.id === a.id)
        throw Error(
          "The caregiver must first create their own patient account with this email.",
        );
      const auth = await db.auth.admin.getUserById(caregiver.id);
      if (!auth.data.user?.email_confirmed_at)
        throw Error("The caregiver must confirm their email first.");
      const expires = new Date(b.expiresAt);
      if (
        !Number.isFinite(expires.getTime()) ||
        expires <= new Date() ||
        expires.getTime() > Date.now() + 180 * 86400000 ||
        b.consent !== true
      )
        throw Error("Confirm consent and choose expiry within 180 days.");
      check(
        await db.from("caregiver_grants").upsert(
          {
            patient_id: a.id,
            caregiver_id: caregiver.id,
            case_id: c.id,
            scope: b.scope,
            expires_at: expires.toISOString(),
            revoked_at: null,
          },
          { onConflict: "patient_id,caregiver_id,case_id" },
        ),
      );
      return json({ saved: true });
    }
    if (b.action === "revoke-delegate") {
      check(
        await db
          .from("caregiver_grants")
          .update({ revoked_at: new Date().toISOString() })
          .eq("id", b.id)
          .eq("patient_id", a.id),
      );
      return json({ saved: true });
    }
    if (b.action === "permission") {
      if (section !== "team") throw Error("Team access required.");
      const target = check(
        await db
          .from("user_profiles")
          .select("id,affiliated_hospital_id")
          .eq("id", b.userId)
          .eq("is_active", true)
          .single(),
      );
      const hospitalId =
        a.role === "admin"
          ? target.affiliated_hospital_id
          : a.affiliated_hospital_id;
      if (
        !hospitalId ||
        target.affiliated_hospital_id !== hospitalId ||
        !["scheduling", "quotes", "billing", "clinical"].includes(b.capability)
      )
        throw Error("Choose staff from this hospital and a capability.");
      check(
        await db.from("staff_permissions").upsert(
          {
            user_id: target.id,
            hospital_id: hospitalId,
            capability: b.capability,
            is_active: b.active === true,
            granted_by: a.id,
          },
          { onConflict: "user_id,hospital_id,capability" },
        ),
      );
      return json({ saved: true });
    }
    if (b.action === "assign-case") {
      if (!operationsRoles.includes(a.role))
        throw Error("Operations access required.");
      const target = check(
        await db
          .from("user_profiles")
          .select("id")
          .eq("id", b.assigneeId)
          .in("role", ["coordinator", "case_manager"])
          .eq("is_active", true)
          .single(),
      );
      const c = check(
        await db
          .from("cases")
          .update({ assigned_coordinator_id: target.id })
          .eq("id", b.caseId)
          .select("id")
          .single(),
      );
      check(
        await db.from("notifications").insert({
          user_id: target.id,
          title: "Case assigned",
          body: "Review your newly assigned case and its next steps.",
          link_url: "/ops/cases/" + c.id,
        }),
      );
      return json({ saved: true });
    }
    if (b.action === "link-whatsapp") {
      if (
        !operationsRoles.includes(a.role) ||
        b.identityVerified !== true ||
        !consultUuid(b.caseId) ||
        text(b.note, 500).length < 10
      )
        throw Error(
          "Verify the sender's identity and document the check before linking.",
        );
      check(
        await db.rpc("mb_whatsapp_link", {
          p_actor: a.id,
          p_event: b.eventId,
          p_case: b.caseId,
          p_note: text(b.note, 500),
        }),
      );
      return json({ saved: true });
    }
    if (!["create", "comment", "transition", "assign"].includes(b.action))
      throw Error("Choose a supported action.");
    if (b.action === "transition") {
      const item = await itemAccess(a,b.id);
      if (item.kind === "partner_order") {
        const buyer = a.role === "patient" && a.id === item.owner_id;
        const staff = operationsRoles.includes(a.role);
        const business = check(await db.from("partner_businesses").select("owner_id,status")
          .eq("id",item.business_id).single());
        const seller = a.role === "local_partner" && business.owner_id === a.id && business.status === "approved";
        const allowed = buyer ? ["accepted","cancelled","disputed"] :
          seller ? ["quoted","rejected","in_progress","completed"] :
          staff ? ["resolved","rejected","quoted","in_progress","completed"] : [];
        if (!allowed.includes(b.status) || !Number.isInteger(b.version))
          return json({error:"This booking decision is unavailable."},403);
      }
    }
    if (b.action === "create") {
      if (
        b.kind === "reschedule" &&
        (!validTimezone(b.data?.timezone) ||
          !Number.isFinite(Date.parse(b.data?.proposedStart)))
      )
        throw Error("Choose a time and timezone.");
      if (b.kind === "obligation") {
        if (
          !operationsRoles.includes(a.role) ||
          !Number.isFinite(b.data?.amount) ||
          b.data.amount <= 0 ||
          !/^[A-Z]{3}$/.test(b.data?.currency || "") ||
          !["receivable", "payable"].includes(b.data?.direction)
        )
          throw Error("Record a positive amount, currency and direction.");
      }
      if (
        b.kind === "credential" &&
        (!/^https:\/\//.test(b.data?.evidenceUrl || "") ||
          !text(b.data?.registration, 200))
      )
        throw Error(
          "Record the registration and an official HTTPS evidence link.",
        );
      if (b.kind === "partner_order") {
        if (b.consent !== true)
          throw Error(
            "Confirm contact-sharing consent before requesting this service.",
          );
        const listing = check(
          await db
            .from("partner_service_listings")
            .select(
              "id,title,price,currency,price_unit,business_id,offer_terms",
            )
            .eq("id", b.data?.listingId)
            .eq("status", "approved")
            .eq("is_active", true)
            .single(),
        );
        b.businessId = listing.business_id;
        b.data = {
          listingId: listing.id,
          listedPrice: listing.price,
          currency: listing.currency,
          priceUnit: listing.price_unit,
          offerTerms: listing.offer_terms,
        };
        b.title = "Service request: " + listing.title;
      }
      // Identity, staff ownership and commercial state cannot be injected through arbitrary JSON.
      b.data = Object.fromEntries(
        Object.entries(b.data || {}).filter(([k]) =>
          [
            "proposedStart",
            "timezone",
            "amount",
            "currency",
            "direction",
            "evidenceUrl",
            "registration",
            "listingId",
            "listedPrice",
            "priceUnit",
            "offerTerms",
          ].includes(k),
        ),
      );
    }
    if (
      b.action === "transition" &&
      b.status === "verified" &&
      (!/^https:\/\//.test(b.data?.evidenceUrl || "") ||
        !Number.isFinite(Date.parse(b.data?.expiresAt)))
    )
      throw Error("Add verified evidence and a valid expiry.");
    const result = check(
      await db.rpc("mb_workspace_action", {
        p_actor: a.id,
        p_action: b.action,
        p_payload: b,
      }),
    );
    return json({ item: result });
  } catch (e) {
    return fail(e);
  }
}
