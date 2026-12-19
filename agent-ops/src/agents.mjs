import { value, iso, runtimeEnv } from "./config.mjs";
import { rows, signature, utcDay } from "./engine.mjs";
import { enquiryPriority, qualityCheck, hash, plainError } from "./policy.mjs";
import { collectSource } from "./sources.mjs";
import { draft } from "./model.mjs";
import { routeEnquiry, careReply } from "./care-routing.mjs";
const age = (v) => Math.max(0, (Date.now() - Date.parse(v)) / 3600000);
async function profiles(ctx, ids) {
  const found = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    if (!batch.length) continue;
    for (const p of value(
      await ctx.db
        .from("user_profiles")
        .select("id,country,timezone,preferred_language,is_active,role")
        .in("id", batch),
    ))
      found.set(p.id, p);
  }
  return found;
}
export async function research(ctx) {
  return ctx.step("permitted-sources", async () => {
    let query = ctx.db.from("agent_ops_sources").select("*");
    const manifest = ctx.checkpoint?.__research_sources;
    if (manifest?.length) query = query.in("id", manifest);
    else query = query.eq("enabled", true).order("last_fetched_at", { nullsFirst: true }).limit(20);
    const sources = value(await query);
    if (ctx.config.freeMode && !manifest && ctx.checkpoint) {
      ctx.checkpoint.__research_sources = sources.map(s => s.id);
      await ctx.saveCheckpoint();
    }
    let collected = 0,
      failed = 0, candidates = 0;
    for (const source of sources) {
      ctx.checkBudget?.();
      try {
        const result = await ctx.step("source:" + source.id, async () => {
          try { return await collectSource(ctx, source); }
          catch (e) {
            if (e.code === "SERVERLESS_YIELD") throw e;
            // Persist the failed attempt too. A slow source must not trap the
            // whole research job in an endless, retry-free yield loop.
            return { failed: true, code: ctx.config.signal?.aborted ? "SOURCE_TIMEOUT" : e.code || "SOURCE_FETCH_FAILED" };
          }
        });
        if (result.failed) throw Object.assign(Error("Source collection needs attention"), { code: result.code });
        collected += result.collected || 0;
        candidates += result.provider_candidates || 0;
        await ctx.event("source", "Source checked", {
          source_id: source.id,
          ...result,
        });
      } catch (e) {
        if (e.code === "SERVERLESS_YIELD") throw e;
        failed++;
        await ctx.finding({
          key: "source:" + source.id,
          title: "Source collection needs attention",
          detail:
            "The source was skipped instead of bypassing its access policy. Check its terms, robots policy, schema or rate limit.",
          priority: 60,
          entityType: "source",
          entityId: source.id,
          evidence: { code: e.code || "SOURCE_FETCH_FAILED" },
        });
      }
    }
    return {
      sources: sources.length,
      new_or_changed_evidence: collected,
      source_failures: failed,
      provider_candidates: candidates,
    };
  });
}
export async function finance(ctx) {
  const due = await ctx.step("consultation-dues", async () => {
    const consultations = await rows(() =>
      ctx.db
        .from("teleconsultations")
        .select(
          "id,patient_id,case_id,workflow_state,payment_status,payment_due_at,starts_at,schedule_version,status,fee_usd",
        )
        .eq("workflow_state", "awaiting_payment")
        .neq("status", "cancelled")
        .order("created_at"),
    );
    let reminders = 0;
    for (const c of consultations) {
      const expired = Date.parse(c.payment_due_at) <= Date.now();
      await ctx.finding({
        key: "consult-due:" + c.id + ":" + c.schedule_version,
        title: expired
          ? "Consultation payment window expired"
          : "Consultation payment awaiting patient",
        detail: expired
          ? "Ask the provider to offer a new time. Do not request payment against an expired schedule."
          : "The schedule is awaiting payment; verify the current appointment before any reminder.",
        priority: expired ? 75 : 85,
        entityType: "consultation",
        entityId: c.id,
        evidence: {
          payment_status: c.payment_status,
          payment_due_at: c.payment_due_at,
          starts_at: c.starts_at,
          fee_usd: c.fee_usd,
        },
      });
      if (!expired && c.payment_status === "unpaid") {
        reminders++;
        await ctx.propose({
          key: `consult-reminder:${c.id}:${c.schedule_version}:${utcDay()}`,
          kind: "portal_notification",
          title: "Review payment reminder",
          priority: 82,
          payload: {
            context: "consultation_due",
            entity_id: c.id,
            user_id: c.patient_id,
            subject: "Your consultation is waiting for payment",
            body: "A consultation time has been offered. Open your appointment to check your local time, the exact fee and checkout currency before completing payment. If the offered time no longer works, ask your provider to update it.",
            link: "/consultations/" + c.id,
          },
        });
      }
    }
    return { consultations: consultations.length, reminder_drafts: reminders };
  });
  const reconcile = await ctx.step("gateway-reconciliation", async () => {
    const payments = await rows(() =>
      ctx.db
        .from("consultation_payments")
        .select(
          "id,consultation_id,order_id,payment_id,status,amount,currency,created_at",
        )
        .in("status", ["creating", "created", "refund_pending"])
        .order("created_at"),
    );
    let checked = 0,
      discrepancies = 0;
    const configured =
      !!runtimeEnv(ctx.config).RAZORPAY_KEY_ID && !!runtimeEnv(ctx.config).RAZORPAY_KEY_SECRET;
    for (const p of payments) {
      if (
        p.status === "refund_pending" ||
        (p.status === "creating" && age(p.created_at) > 0.5)
      )
        await ctx.finding({
          key: "payment-review:" + p.id,
          title:
            p.status === "refund_pending"
              ? "Refund awaiting reconciliation"
              : "Checkout creation needs reconciliation",
          detail:
            "Review the authoritative gateway record and the portal payment entry. This agent never initiates charges, captures, transfers or refunds.",
          priority: 94,
          entityType: "consultation",
          entityId: p.consultation_id,
          evidence: {
            status: p.status,
            amount_minor: p.amount,
            currency: p.currency,
            order_id: p.order_id,
          },
        });
      if (!configured || !p.order_id || checked >= 20) continue;
      const response = await fetch(
        "https://api.razorpay.com/v1/orders/" +
          encodeURIComponent(p.order_id) +
          "/payments",
        {
          headers: {
            Authorization:
              "Basic " +
              Buffer.from(
                runtimeEnv(ctx.config).RAZORPAY_KEY_ID +
                  ":" +
                  runtimeEnv(ctx.config).RAZORPAY_KEY_SECRET,
              ).toString("base64"),
          },
          signal: AbortSignal.any([AbortSignal.timeout(12000), ...(ctx.config.signal ? [ctx.config.signal] : [])]),
        },
      );
      if (!response.ok)
        throw plainError(
          "GATEWAY_READ_" + response.status,
          "Gateway reconciliation could not read records",
        );
      const remote = await response.json();
      checked++;
      const captured = remote.items?.find((x) => x.status === "captured");
      if (
        captured &&
        (p.status !== "refund_pending" || captured.refund_status === "full")
      ) {
        discrepancies++;
        await ctx.finding({
          key: "gateway-mismatch:" + p.id,
          title: "Gateway and portal payment states need review",
          detail:
            "The gateway reports captured money or a refund that needs portal reconciliation. Open the appointment; do not charge the patient again.",
          priority: 99,
          entityType: "consultation",
          entityId: p.consultation_id,
          evidence: {
            portal_status: p.status,
            gateway_status: captured.status,
            refund_status: captured.refund_status || null,
            amount_matches:
              captured.amount === p.amount && captured.currency === p.currency,
          },
        });
      }
    }
    if (!configured)
      await ctx.finding({
        key: "gateway-not-configured",
        title: "Read-only payment reconciliation not configured",
        detail:
          "Add the Razorpay account keys to the separate worker to compare gateway state. Portal due monitoring remains active.",
        priority: 70,
        entityType: "configuration",
      });
    return {
      pending_payments: payments.length,
      gateway_reads: checked,
      discrepancies,
      gateway_configured: configured,
      remaining_gateway_checks: Math.max(
        0,
        payments.filter((p) => p.order_id).length - checked,
      ),
    };
  });
  const ledger = await ctx.step("recorded-ledger", async () => {
    const entries = await rows(() =>
      ctx.db
        .from("agent_ops_ledger")
        .select("*")
        .eq("status", "open")
        .lte("due_at", iso())
        .order("due_at"),
    );
    let reminders = 0;
    for (const entry of entries) {
      await ctx.finding({
        key: "ledger:" + entry.id,
        title:
          entry.direction === "payable"
            ? "Recorded partner/provider payable is due"
            : "Recorded receivable is due",
        detail:
          "This is an explicitly recorded obligation, not an inferred debt from a quote or transport estimate. Review the evidence reference and payment history.",
        priority: 90,
        entityType: "ledger",
        entityId: entry.id,
        evidence: {
          direction: entry.direction,
          reference: entry.reference,
          amount_minor: entry.amount_minor,
          currency: entry.currency,
          due_at: entry.due_at,
        },
      });
      if (entry.direction === "receivable") {
        reminders++;
        await ctx.propose({
          key: `ledger:${entry.id}:${utcDay()}`,
          kind: "portal_notification",
          title: "Review recorded-balance reminder",
          priority: 75,
          payload: {
            context: "ledger_due",
            entity_id: entry.id,
            user_id: entry.counterparty_id,
            subject: "Please review your recorded balance",
            body: `A recorded balance (${entry.reference}) is due for review. Contact your care team to confirm the statement, payment options and any discrepancy before paying. This message does not charge your account.`,
            link: entry.case_id
              ? "/patient/cases/" + entry.case_id
              : "/profile",
          },
        });
      }
    }
    return { due_obligations: entries.length, reminder_drafts: reminders };
  });
  const portalObligations = await ctx.step("portal-obligations", async () => {
    const items = await rows(() =>
      ctx.db
        .from("workspace_items")
        .select("id,status,due_at,data,updated_at")
        .eq("kind", "obligation")
        .not("status", "in", "(settled,cancelled)")
        .order("created_at"),
    );
    for (const item of items)
      await ctx.finding({
        key: "portal-obligation:" + item.id,
        title: "Portal obligation needs finance review",
        detail:
          "Review the recorded amount, evidence and current status in the portal. This finding does not establish a payment or move money.",
        priority:
          item.status === "disputed"
            ? 90
            : Date.parse(item.due_at) < Date.now()
              ? 80
              : 50,
        entityType: "portal_obligation",
        entityId: item.id,
        evidence: {
          status: item.status,
          due_at: item.due_at,
          amount: item.data?.amount,
          currency: item.data?.currency,
          link: "/workspace/finance?item=" + item.id,
        },
      });
    return { portal_obligations: items.length };
  });
  return { ...due, ...reconcile, ...ledger, ...portalObligations };
}
export async function enquiries(ctx) {
  return ctx.step("two-sided-care-queue", async () => {
    const cases = await rows(() =>
      ctx.db
        .from("cases")
        .select(
          "id,case_number,patient_id,stage,urgency_level,emergency_flagged,arrival_datetime,preferred_language,last_activity_at",
        )
        .neq("stage", "10_closed")
        .order("created_at"),
    );
    const people = await profiles(ctx, [
      ...new Set(cases.map((c) => c.patient_id)),
    ]);
    let patient = 0,
      hospital = 0;
    for (const c of cases) {
      const progress = await ctx.step("care-case:" + c.id, async () => {
      const p = people.get(c.patient_id);
      if (!p?.is_active) return { waiting: 0 };
      const latest = value(
        await ctx.db
          .from("case_messages")
          .select("id,sender_type,created_at,emergency_triggered,message_text")
          .eq("case_id", c.id)
          .neq("sender_type", "system")
          .order("created_at", { ascending: false })
          .limit(1),
      )[0];
      if (!latest || latest.sender_type !== "patient") return { waiting: 0 };
      const waiting = age(latest.created_at),
        rank = enquiryPriority({
          emergency: c.emergency_flagged || latest.emergency_triggered,
          ageHours: waiting,
          arrivalHours: c.arrival_datetime
            ? (Date.parse(c.arrival_datetime) - Date.now()) / 3600000
            : null,
        });
      await ctx.finding({
        key: "patient-message:" + latest.id,
        title:
          rank.score === 100
            ? "Urgent human review required"
            : "Patient is waiting for a care-team reply",
        detail:
          rank.reasons.join(" · ") +
          ". Prioritisation is operational; a clinician or coordinator must assess the request.",
        priority: rank.score,
        entityType: "case",
        entityId: c.id,
        evidence: {
          case_number: c.case_number,
          message_id: latest.id,
          waiting_hours: Math.floor(waiting),
          region: p.country === "India" ? "India" : "International",
          country: p.country,
          timezone: p.timezone,
          language: p.preferred_language || c.preferred_language,
        },
      });
      // No raw clinical message or report is sent to a language-model provider.
      if (
        rank.score < 100 &&
        !(await ctx.exists("patient-reply:v2:" + latest.id))
      ) {
        const routes = routeEnquiry(latest.message_text);
        const [consult, quote] = await Promise.all([
          ctx.db
            .from("teleconsultations")
            .select("id,payment_status,workflow_state,starts_at")
            .eq("case_id", c.id)
            .order("created_at", { ascending: false })
            .limit(1),
          ctx.db
            .from("quotes")
            .select("id,status,is_verified")
            .eq("case_id", c.id)
            .order("created_at", { ascending: false })
            .limit(1),
        ]);
        const consultation = value(consult)[0],
          currentQuote = value(quote)[0];
        const payload = {
          case_id: c.id,
          message_id: latest.id,
          language: "English",
          preferred_language:
            p.preferred_language || c.preferred_language || "English",
          routes,
          consultation_snapshot: consultation || null,
          quote_snapshot: currentQuote || null,
          body: careReply({ routes, consultation, quote: currentQuote }),
        };
        await ctx.propose({
          key: "patient-reply:v2:" + latest.id,
          kind: "case_reply",
          title: "Review patient reply · " + routes.join(", "),
          priority: rank.score,
          payload,
        });
      }
      return { waiting: 1 };
      });
      patient += progress.waiting || 0;
    }
    const requests = await rows(() =>
      ctx.db
        .from("quote_requests")
        .select("id,case_id,hospital_id,status,created_at")
        .eq("status", "pending_hospital")
        .order("created_at"),
    );
    for (const r of requests) {
      if (age(r.created_at) < 24) continue;
      hospital++;
      await ctx.finding({
        key: "hospital-quote:" + r.id,
        title: "Hospital quote response is overdue",
        detail:
          "Request an itemised hospital response or ask whether more existing records are needed. Never invent a price or send a medical report to a new recipient.",
        priority: 80,
        entityType: "case",
        entityId: r.case_id,
        evidence: {
          request_id: r.id,
          hospital_id: r.hospital_id,
          waiting_hours: Math.floor(age(r.created_at)),
        },
      });
    }
    const handoffs = await rows(() =>
      ctx.db
        .from("escalations")
        .select("id,case_id,status,created_at,country,language")
        .in("status", ["open", "claimed"])
        .order("created_at"),
    );
    for (const h of handoffs)
      await ctx.finding({
        key: "handoff:" + h.id,
        title: "Care-assistant handoff needs a person",
        detail:
          "Open the case to review the patient-authorised conversation and respond from the coordinator workspace.",
        priority: age(h.created_at) > 4 ? 96 : 86,
        entityType: "case",
        entityId: h.case_id,
        evidence: {
          handoff_id: h.id,
          status: h.status,
          country: h.country,
          language: h.language,
        },
      });
    return {
      active_cases_checked: cases.length,
      patient_waiting: patient,
      hospital_waiting: hospital,
      handoffs: handoffs.length,
    };
  });
}
export async function partners(ctx) {
  return ctx.step("partner-follow-ups", async () => {
    const leads = await rows(() =>
      ctx.db
        .from("partner_service_enquiries")
        .select("id,listing_id,created_at,status")
        .eq("status", "new")
        .order("created_at"),
    );
    for (const lead of leads) {
      const listing = value(
        await ctx.db
          .from("partner_service_listings")
          .select("business_id")
          .eq("id", lead.listing_id)
          .maybeSingle(),
      );
      const business = listing
        ? value(
            await ctx.db
              .from("partner_businesses")
              .select("owner_id,name")
              .eq("id", listing.business_id)
              .maybeSingle(),
          )
        : null;
      await ctx.finding({
        key: "partner-enquiry:" + lead.id,
        title: "Partner service enquiry awaits follow-up",
        detail:
          "The customer consented to sharing the enquiry with this partner. Check that the provider has responded; do not forward medical records.",
        priority: age(lead.created_at) > 24 ? 85 : 60,
        entityType: "partner_enquiry",
        entityId: lead.id,
        evidence: {
          business_id: listing?.business_id,
          waiting_hours: Math.floor(age(lead.created_at)),
        },
      });
      if (business && age(lead.created_at) > 4)
        await ctx.propose({
          key: `partner-lead:${lead.id}:${utcDay()}`,
          kind: "portal_notification",
          title: "Review partner enquiry reminder",
          priority: 70,
          payload: {
            context: "partner_enquiry",
            entity_id: lead.id,
            user_id: business.owner_id,
            subject: "A customer enquiry is waiting",
            body: "A customer service enquiry is still marked new in your partner workspace. Review the requested service, contact the customer using the details they consented to share, and update the enquiry status.",
            link: "/partner/services",
          },
        });
    }
    const businesses = await rows(() =>
      ctx.db
        .from("partner_businesses")
        .select("id,status,created_at")
        .eq("status", "pending")
        .order("created_at"),
    );
    for (const b of businesses)
      if (age(b.created_at) > 24)
        await ctx.finding({
          key: "business-review:" + b.id,
          title: "Business application awaits verification",
          detail:
            "Review credentials and service scope before approval. The agent does not verify accreditation or grant access to patient records.",
          priority: 65,
          entityType: "business",
          entityId: b.id,
          evidence: { waiting_hours: Math.floor(age(b.created_at)) },
        });
    const tasks = await rows(() =>
      ctx.db
        .from("logistics_tasks")
        .select("id,case_id,status,scheduled_at,partner_id")
        .in("status", ["assigned", "en_route", "delayed"])
        .order("created_at"),
    );
    for (const t of tasks)
      if (t.status === "delayed" || Date.parse(t.scheduled_at) < Date.now())
        await ctx.finding({
          key: "ground-task:" + t.id,
          title: "Ground support task needs a status check",
          detail:
            "Contact the assigned partner through operations and verify arrival or completion. An estimated payout is not treated as a settled or overdue invoice.",
          priority: 94,
          entityType: "case",
          entityId: t.case_id,
          evidence: {
            task_id: t.id,
            status: t.status,
            scheduled_at: t.scheduled_at,
          },
        });
    const orders = await rows(() => ctx.db.from("workspace_items")
      .select("id,created_at").eq("kind","partner_order").eq("status","open").order("created_at"));
    for (const order of orders) {
      if (age(order.created_at) <= 24) continue;
      await ctx.finding({
        key: "partner-order:" + order.id,
        title: "A partner booking is awaiting a quote",
        detail: "Review the booking and follow up with the assigned business.",
        priority: 60, entityType: "workspace_item", entityId: order.id,
        evidence: {waiting_hours:Math.floor(age(order.created_at))},
      });
    }
    return {
      open_bookings: orders.length,
      new_enquiries: leads.length,
      pending_businesses: businesses.length,
      active_ground_tasks: tasks.length,
    };
  });
}
export async function outreach(ctx) {
  return ctx.step("prioritised-campaign-drafts", async () => {
    const rebuild=ctx.job.checkpoint?.rebuild;
    if(rebuild && await ctx.exists(`campaign:${rebuild.campaign_id}:contact:${rebuild.contact_id}:replacement:${rebuild.action_id}:${rebuild.revision}`))return {existing_replacement:true};
    let campaignQuery=ctx.db.from("agent_ops_campaigns").select("*").eq("status","active");
    if(rebuild?.campaign_id)campaignQuery=campaignQuery.eq("id",rebuild.campaign_id);
    const campaigns = value(
      await campaignQuery
        .order("priority", { ascending: false })
        .limit(10),
    );
    if(rebuild && !campaigns.length)throw plainError("REPLACEMENT_BLOCKED","The selected outreach campaign is no longer active");
    let drafted = 0,
      eligible = 0;
    for (const c of campaigns) {
      let q = ctx.db
        .from("agent_ops_contacts")
        .select("id,name,organization,kind,country,language")
        .eq("kind", c.audience_kind)
        .eq("outreach_allowed", true)
        .is("suppressed_at", null)
        .order("created_at")
        .limit(100);
      if (c.country) q = q.eq("country", c.country);
      if(rebuild?.contact_id)q=q.eq("id",rebuild.contact_id);
      const contacts = value(await q);
      if(rebuild && !contacts.length)throw plainError("REPLACEMENT_BLOCKED","The selected contact is no longer eligible");
      eligible += contacts.length;
      for (const contact of contacts) {
        const key = `campaign:${c.id}:contact:${contact.id}` + (rebuild ? `:replacement:${rebuild.action_id}:${rebuild.revision}` : "");
        if (await ctx.exists(key)) continue;
        if (drafted >= (ctx.config.freeMode ? 1 : 2))
          return {
            campaigns: campaigns.length,
            eligible_contacts: eligible,
            drafted,
          };
        const result = await draft(ctx, {
          purpose:
            "Prepare a concise partnership introduction addressed to a business or NGO; do not imply an existing partnership.",
          input: {
            campaign: { name: c.name, goal: c.goal },
            contact: {
              name: contact.name,
              organization: contact.organization,
              kind: contact.kind,
              country: contact.country,
              language: contact.language,
            },
            platform_facts: [
              "India care coordination portal",
              "Hospital and specialist directories",
              "Private patient-selected report sharing",
              "Separate partner service listing review",
              "Lifetime case records and recovery communication; clinical services quoted separately",
            ],
          },
          schema:
            "subject (string), body (string), blocked_reason (optional string)",
        });
        const payload = {
          contact_id: contact.id,
          campaign_id: c.id,
          campaign_signature: signature(c),
          subject: String(result.data.subject || "").slice(0, 160),
          body: String(result.data.body || ""),
          language: contact.language,
        };
        await ctx.propose({
          key,
          kind: "email",
          title: `Partnership introduction · ${contact.organization}`,
          payload,
          priority: c.priority,
          quality: {
            ...qualityCheck("email", payload),
            model: result.model,
            usage: result.usage,
            template: result.template === true,
          },
        });
        drafted++;
      }
    }
    return {
      campaigns: campaigns.length,
      eligible_contacts: eligible,
      drafted,
    };
  });
}
export async function content(ctx) {
  return ctx.step("evidence-backed-content", async () => {
    const rebuild=ctx.job.checkpoint?.rebuild;
    if(rebuild && await ctx.exists(`brief:${rebuild.brief_id}:replacement:${rebuild.action_id}:${rebuild.revision}`)){
      value(await ctx.db.from("agent_ops_briefs").update({status:"drafted"}).eq("id",rebuild.brief_id).eq("status","queued"));
      return {existing_replacement:true};
    }
    let briefQuery=ctx.db.from("agent_ops_briefs").select("*").eq("status","queued");
    if(rebuild?.brief_id)briefQuery=briefQuery.eq("id",rebuild.brief_id);
    const briefs = value(
      await briefQuery
        .order("priority", { ascending: false })
        .limit(ctx.config.freeMode ? 1 : 2),
    );
    if(rebuild && !briefs.length)throw plainError("REPLACEMENT_BLOCKED","The selected brief is no longer queued");
    let drafted = 0,
      blocked = 0;
    for (const brief of briefs) {
      const key = "brief:" + brief.id + (rebuild ? `:replacement:${rebuild.action_id}:${rebuild.revision}` : "");
      if (await ctx.exists(key)) {
        value(await ctx.db.from("agent_ops_briefs").update({status:"drafted"}).eq("id",brief.id).eq("status","queued"));
        continue;
      }
      const evidence = value(
        await ctx.db
          .from("agent_ops_evidence")
          .select("id,title,url,excerpt,metadata,content_hash")
          .in("id", brief.evidence_ids)
          .eq("review_status", "accepted"),
      );
      if (evidence.length !== brief.evidence_ids.length || !evidence.length) {
        if(rebuild)throw plainError("REPLACEMENT_BLOCKED","The selected brief needs accepted current source evidence before rebuilding");
        blocked++;
        await ctx.finding({
          key: "brief-evidence:" + brief.id,
          title: "Content brief needs approved evidence",
          detail:
            "Accept relevant source records before drafting. Evidence cannot be fabricated or silently substituted.",
          priority: 65,
          entityType: "brief",
          entityId: brief.id,
        });
        continue;
      }
      const result = await draft(ctx, {
        purpose:
          "Write a clear original educational article for the MedBridge portal. Use the evidence for cautious context, not diagnosis or treatment recommendations. Explain limitations. Never quote more than 25 words from a source.",
        input: {
          brief: {
            title: brief.title,
            audience: brief.audience,
            instructions: brief.instructions,
          },
          evidence,
        },
        schema:
          "title (string), summary (string, under 300 characters), body (string, 500–7000 characters), evidence_ids (array of supplied IDs actually used), blocked_reason (optional string)",
      });
      const used = Array.isArray(result.data.evidence_ids)
        ? result.data.evidence_ids
        : [];
      const known = new Set(evidence.map((e) => e.id));
      if (!used.length || used.some((id) => !known.has(id)))
        throw plainError("MODEL_CITATIONS", "Model cited unsupported evidence");
      const payload = {
        brief_id: brief.id,
        title: String(result.data.title || "").slice(0, 160),
        summary: String(result.data.summary || "").slice(0, 300),
        body: String(result.data.body || ""),
        slug:
          brief.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 85) +
          "-" +
          brief.id.slice(0, 8),
        evidence_ids: used,
        evidence_hashes: Object.fromEntries(
          evidence
            .filter((e) => used.includes(e.id))
            .map((e) => [e.id, e.content_hash]),
        ),
        citations: evidence
          .filter((e) => used.includes(e.id))
          .map((e) => ({ id: e.id, title: e.title, url: e.url })),
      };
      const quality = {
        ...qualityCheck("content_publish", payload),
        model: result.model,
        usage: result.usage,
        template: result.template === true,
      };
      await ctx.propose({
        key,
        kind: "content_publish",
        title: (result.template ? "Complete editorial template · " : "Review article · ") + payload.title,
        payload,
        priority: brief.priority,
        quality,
      });
      value(
        await ctx.db
          .from("agent_ops_briefs")
          .update({ status: "drafted" })
          .eq("id", brief.id)
          .eq("status", "queued"),
      );
      drafted++;
    }
    return { briefs: briefs.length, drafted, blocked };
  });
}
export async function quality(ctx) {
  return ctx.step("operational-health", async () => {
    const portal = value(
      await ctx.db
        .from("workspace_items")
        .select("id,kind,status,due_at,assignee_id")
        .lt("due_at", iso())
        .not(
          "status",
          "in",
          "(completed,cancelled,closed,resolved,rejected,verified,settled)",
        )
        .order("due_at")
        .limit(500),
    );
    for (const item of portal)
      await ctx.finding({
        key: "portal-work:" + item.id,
        title: "Care action overdue",
        detail:
          "Open the portal exception queue, assign an owner and record an outcome. No clinical interpretation or automatic closure was performed.",
        priority: item.kind === "aftercare" ? 95 : 80,
        entityType: "care_action",
        entityId: item.id,
        evidence: {
          kind: item.kind,
          status: item.status,
          due_at: item.due_at,
          assigned: !!item.assignee_id,
          link: "/workspace/care?item=" + item.id,
        },
      });
    const failed = value(
      await ctx.db
        .from("agent_ops_jobs")
        .select("id,agent_id,error_code,finished_at,created_at")
        .eq("status", "failed")
        .order("created_at", { ascending: false })
        .limit(100),
    );
    for (const j of failed)
      await ctx.finding({
        key: "failed-run:" + j.id,
        title: "Agent run exhausted its retries",
        detail:
          "Inspect the step history and error code. Correct the cause before retrying; action receipts remain in place.",
        priority: 90,
        entityType: "job",
        entityId: j.id,
        evidence: { agent_id: j.agent_id, error_code: j.error_code },
      });
    const actions = value(
      await ctx.db
        .from("agent_ops_actions")
        .select("id,status,created_at,quality,kind")
        .in("status", ["proposed", "failed", "unknown"])
        .order("created_at")
        .limit(500),
    );
    for (const a of actions)
      if (
        a.status === "unknown" ||
        a.status === "failed" ||
        a.quality?.pass === false ||
        age(a.created_at) > 48
      )
        await ctx.finding({
          key: "action-review:" + a.id,
          title:
            a.status === "unknown"
              ? "Delivery outcome is uncertain; do not auto-retry"
              : "Action needs review",
          detail:
            a.status === "unknown"
              ? "Check the email provider before recording delivery or preparing a new send. SMTP cannot guarantee exactly-once delivery."
              : "Check quality issues, action relevance and review age before approval.",
          priority: a.status === "unknown" ? 98 : 70,
          entityType: "action",
          entityId: a.id,
          evidence: { status: a.status, kind: a.kind, quality: a.quality },
        });
    const stale = value(
      await ctx.db
        .from("agent_ops_sources")
        .select("id,name,terms_reviewed_at,failures")
        .eq("enabled", true),
    );
    for (const s of stale)
      if (age(s.terms_reviewed_at) > 90 * 24 || s.failures >= 3)
        await ctx.finding({
          key: "source-policy:" + s.id,
          title: "Source policy or health review required",
          detail:
            "Source collection pauses when its terms review expires. Recheck access conditions, licensing, request limits and selectors.",
          priority: 75,
          entityType: "source",
          entityId: s.id,
          evidence: {
            terms_reviewed_at: s.terms_reviewed_at,
            failures: s.failures,
          },
        });
    return {
      failed_runs: failed.length,
      actions_checked: actions.length,
      sources_checked: stale.length,
    };
  });
}
export const handlers = {
  research,
  finance,
  enquiries,
  partners,
  outreach,
  content,
  quality,
};
