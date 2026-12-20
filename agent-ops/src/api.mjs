import { refreshedCaseDraft } from "./review.mjs";
import { z } from "zod";
import { value, iso, runtimeEnv } from "./config.mjs";
import {
  uuid,
  hash,
  sourcePolicy,
  contactSchema,
  campaignSchema,
  briefSchema,
  ledgerSchema,
  qualityCheck,
  plainError,
} from "./policy.mjs";
import { DEFAULT_SOURCES } from "./sources.mjs";
import { discoverySources } from './provider-discovery.mjs';
import { currentActionContext } from "./actions.mjs";
import { reviewConflict, reviewHealth } from "./review-adapter.mjs";
import { predicateKeys } from "./review-renewal.mjs";
import { HybridResidualPlanner } from "./residual-hybrid.mjs";
import { parseResidual } from "./residual-model.mjs";
const residualPlanners = new Map();
const TABLES = {
  agents: "agent_ops_agents",
  jobs: "agent_ops_jobs",
  actions: "agent_ops_actions",
  findings: "agent_ops_findings",
  sources: "agent_ops_sources",
  evidence: "agent_ops_evidence",
  contacts: "agent_ops_contacts",
  campaigns: "agent_ops_campaigns",
  briefs: "agent_ops_briefs",
  ledger: "agent_ops_ledger",
  publications: "agent_ops_publications",
  audit: "agent_ops_audit",
  providers: "agent_ops_provider_candidates",
};
const orderFor = {
  agents: "priority",
  jobs: "created_at",
  actions: "created_at",
  findings: "priority",
  sources: "created_at",
  evidence: "fetched_at",
  contacts: "created_at",
  campaigns: "priority",
  briefs: "priority",
  ledger: "due_at",
  publications: "published_at",
  audit: "created_at",
  providers: "created_at",
};
const selectFor = {
  contacts:
    "id,name,organization,email,kind,country,language,permission_reference,outreach_allowed,suppressed_at,created_at",
};
async function audit(db, actor, event, id, details = {}) {
  value(
    await db.from("agent_ops_audit").insert({
      actor_id: actor.id,
      event,
      entity_id: String(id || ""),
      details,
    }),
  );
}
export async function records(db, url) {
  const type = url.searchParams.get("type");
  if (!TABLES[type]) throw Error("Choose a valid collection");
  const page = Math.max(
    0,
    Math.min(1000, Number(url.searchParams.get("page")) || 0),
  );
  let q = db
    .from(TABLES[type])
    .select(selectFor[type] || "*", { count: "exact" })
    .order(orderFor[type], { ascending: type === "ledger" });
  const state = url.searchParams.get("status");
  if (
    state &&
    [
      "jobs",
      "actions",
      "findings",
      "evidence",
      "briefs",
      "ledger",
      "campaigns",
      "providers",
    ].includes(type)
  )
    q = q.eq(
      type === "findings"
        ? "state"
        : type === "evidence"
          ? "review_status"
          : "status",
      state,
    );
  const agent = url.searchParams.get("agent");
  if (agent && ["jobs", "actions", "findings"].includes(type))
    q = q.eq("agent_id", agent);
  const result = await q.range(page * 50, page * 50 + 49);
  value(result);
  return { records: result.data, count: result.count, page, page_size: 50,
    ...(type === 'providers' ? {coverage:value(await db.rpc('mb_agent_provider_coverage'))}: {}) };
}
export async function overview(db, config, actor) {
  const results = await Promise.all([
    db
      .from("agent_ops_agents")
      .select("*")
      .order("priority", { ascending: false }),
    db
      .from("agent_ops_workers")
      .select("*")
      .order("heartbeat_at", { ascending: false })
      .limit(20),
    db.from("agent_ops_settings").select("*").single(),
    db
      .from("agent_ops_jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "queued"),
    db
      .from("agent_ops_jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "running"),
    db
      .from("agent_ops_jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "failed"),
    db
      .from("agent_ops_actions")
      .select("id", { count: "exact", head: true })
      .eq("status", "proposed"),
    db
      .from("agent_ops_findings")
      .select("id", { count: "exact", head: true })
      .eq("state", "open")
      .gte("priority", 85),
    db
      .from("agent_ops_evidence")
      .select("id", { count: "exact", head: true })
      .eq("review_status", "pending"),
    db
      .from("agent_ops_jobs")
      .select(
        "id,agent_id,status,attempts,created_at,started_at,finished_at,error_code,summary",
      )
      .order("created_at", { ascending: false })
      .limit(20),
    db.from("agent_ops_usage").select("*").eq("day", iso().slice(0, 10)),
  ]);
  results.forEach(value);
  return {
    actor: { id: actor.id, name: actor.full_name },
    agents: results[0].data,
    workers: results[1].data,
    settings: results[2].data,
    counts: {
      queued: results[3].count,
      running: results[4].count,
      failed: results[5].count,
      review: results[6].count,
      urgent: results[7].count,
      evidence: results[8].count,
    },
    recent_runs: results[9].data,
    usage: results[10].data,
    readiness: {
      free_mode: !!config.freeMode,
      worker_interval_seconds: config.freeMode ? 1800 : 120,
      drafting_mode: config.draftMode || "model",
      ...(config.reviewRenewal ? { review_renewal: await reviewHealth(db) } : {}),
      model: !!runtimeEnv(config).GROQ_API_KEY,
      email:
        config.emailEnabled &&
        !!runtimeEnv(config).SMTP_USER &&
        !!runtimeEnv(config).SMTP_APP_PASSWORD,
      gateway:
        !!runtimeEnv(config).RAZORPAY_KEY_ID && !!runtimeEnv(config).RAZORPAY_KEY_SECRET,
      portal: config.portalUrl,
      app: config.appUrl,
    },
  };
}
export async function mutate(db, config, actor, path, b) {
  if(path === '/api/providers/sources') {
    if(b.reviewed!==true)throw Error('Review the OpenStreetMap licence and sampling limits first');
    let added=0;
    const proposed=b.areas===undefined?discoverySources(b.area):z.array(z.object({
      city:z.string().trim().min(2).max(80),lat:z.number().min(6).max(38),lon:z.number().min(68).max(98)
    })).min(1).max(20).parse(b.areas).flatMap(area=>discoverySources(area));
    for(const source of proposed)sourcePolicy(source,config.allowedHosts);
    for(const source of proposed){
      if(value(await db.from('agent_ops_sources').select('id').eq('url',source.url).maybeSingle()))continue;
      value(await db.from('agent_ops_sources').insert(source));added++;
    }
    await audit(db,actor,'provider_sources_registered','sources',{added});return {added};
  }
  if(path === '/api/providers/review') {
    const review=z.object({name:z.string().trim().max(200),city:z.string().trim().max(100),kind:z.enum(['hospital','doctor']),official_url:z.string().max(1500),note:z.string().trim().min(10).max(2000),registration_reference:z.string().max(1500).optional(),specialty:z.string().max(150).optional(),qualifications:z.string().max(500).optional(),target_id:uuid.optional()}).parse(b.review);
    if(b.decision!=='reject' && new URL(z.url().parse(review.official_url)).protocol!=='https:')throw Error('Official reference requires HTTPS');
    const claims=z.array(z.object({name:z.string().trim().min(2).max(150),url:z.url().max(1500).refine(u=>new URL(u).protocol==='https:','HTTPS service reference required')})).max(40).parse(b.services || []);
    return {target_id:value(await db.rpc('mb_agent_provider_decide',{p_actor:actor.id,p_id:uuid.parse(b.id),p_revision:z.number().int().positive().parse(b.revision),p_decision:z.enum(['publish','reject','duplicate']).parse(b.decision),p_review:{...review,service_claims:claims}}))};
  }
  if (path === "/api/residual-plan") {
    if (config.freeMode) throw Error("Research solver runs are disabled on free hosting. Use the local research CLI; operational review and approvals remain available.");
    const { w } = parseResidual(b.workflow);
    if (w.actions.length > 12 || w.history.filter(h => h.status === "unknown").length > 4)
      throw Error("Interactive planning supports at most 12 actions and four unknown outcomes; use the bounded CLI for larger contracts");
    // Existing HTTP authentication and origin checks apply. User-supplied grant
    // fields are modeling assertions, never trusted database authorizations.
    if (!residualPlanners.has(actor.id)) {
      residualPlanners.set(actor.id, new HybridResidualPlanner({ maxWork: 20_000, maxCacheEntries: 32 }));
      if (residualPlanners.size > 16) {
        const oldest=residualPlanners.keys().next().value;
        await residualPlanners.get(oldest).close();residualPlanners.delete(oldest);
      }
    }
    return { plan: await residualPlanners.get(actor.id).plan(w), analysis_only: true,
      can_execute: false, authority_source: "request_assertions",
      message: "Planning does not approve or execute actions. Live actions still require the existing database review guard." };
  }
  if (path === "/api/review-links") {
    const id=uuid.parse(b.id), related=[...new Set(z.array(uuid).max(19).parse(b.related_ids))];
    const predicate=b.predicate??null;
    if (predicate) {
      if (JSON.stringify(predicate).length>12000) throw Error("Shared constraint is too large");
      const allowed=new Set([id,...related].flatMap(id=>["eligible:"+id,"quote_total:"+id]));
      if (predicateKeys(predicate).some(key=>!allowed.has(key))) throw Error("Shared conditions must use the selected actions' eligible or quote_total facts");
    }
    const result=await db.rpc("mb_agent_review_link",{
      p_actor:actor.id,p_id:id,p_related:related,
      p_reason:z.string().trim().min(10).max(1000).parse(b.reason),
      p_expected_revision:z.number().int().positive().parse(b.revision),p_predicate:predicate,
    });
    if(reviewConflict(result.error))throw plainError("ACTION_STALE",result.error.message);
    return value(result);
  }
  if (path === "/api/settings") {
    const input = z
      .object({
        paused: z.boolean(),
        model_tokens_per_day: z.number().int().min(0).max(1000000),
        emails_per_day: z.number().int().min(0).max(200),
      })
      .parse(b);
    value(
      await db
        .from("agent_ops_settings")
        .update({ ...input, updated_at: iso() })
        .eq("id", true),
    );
    await audit(db, actor, "settings_updated", "global", input);
    return { saved: true };
  }
  if (path === "/api/agents") {
    const input = z
      .object({
        id: z.string().max(40),
        enabled: z.boolean(),
        interval_seconds: z.number().int().min(300).max(604800),
        priority: z.number().int().min(1).max(100),
      })
      .parse(b);
    const old = value(
      await db
        .from("agent_ops_agents")
        .select("version")
        .eq("id", input.id)
        .single(),
    );
    const { id, ...update } = input;
    value(
      await db
        .from("agent_ops_agents")
        .update({ ...update, version: old.version + 1, updated_at: iso() })
        .eq("id", id),
    );
    await audit(db, actor, "agent_configured", id, update);
    return { saved: true };
  }
  if (path === "/api/run") {
    const id = z.string().max(40).parse(b.agent_id),
      agent = value(
        await db.from("agent_ops_agents").select("*").eq("id", id).single(),
      );
    if (!agent.enabled) throw Error("Enable this agent before running it");
    const settings = value(
      await db.from("agent_ops_settings").select("paused").single(),
    );
    if (settings.paused) throw Error("Resume the system before starting a run");
    const queued = await db
      .from("agent_ops_jobs")
      .select("id", { count: "exact", head: true })
      .eq("agent_id", id)
      .in("status", ["queued", "running"]);
    value(queued);
    if (queued.count >= 3)
      throw Error("This agent already has work queued or running");
    value(
      await db.from("agent_ops_jobs").insert({
        agent_id: id,
        dedupe_key: "manual:" + crypto.randomUUID(),
        priority: agent.priority,
        max_attempts: agent.max_attempts,
      }),
    );
    await audit(db, actor, "agent_queued", id);
    return { queued: true };
  }
  if (path === "/api/jobs") {
    const id = uuid.parse(b.id),
      action = z.enum(["retry", "cancel"]).parse(b.action),
      job = value(
        await db.from("agent_ops_jobs").select("*").eq("id", id).single(),
      );
    if (action === "retry" && job.status !== "failed")
      throw Error("Only failed runs can be retried");
    if (action === "cancel" && job.status !== "queued")
      throw Error(
        "Only queued runs can be cancelled; pause agents to prevent more work",
      );
    value(
      await db
        .from("agent_ops_jobs")
        .update(
          action === "retry"
            ? {
                status: "queued",
                attempts: 0,
                available_at: iso(),
                error_code: null,
                finished_at: null,
              }
            : { status: "cancelled", finished_at: iso() },
        )
        .eq("id", id)
        .eq("status", job.status),
    );
    await audit(db, actor, "job_" + action, id);
    return { saved: true };
  }
  if (path === "/api/actions") {
    const id = uuid.parse(b.id),
      action = z
        .enum(["approve", "reject", "edit", "refresh", "reopen", "rebuild", "resolve_unknown"])
        .parse(b.action),
      current = value(
        await db
          .from("agent_ops_actions")
          .select("*")
          .eq("id", id)
          .maybeSingle(),
      );
    if (!current)
      throw Object.assign(
        Error("This draft no longer exists. Refresh the inbox."),
        { code: "RECORD_UNAVAILABLE" },
      );
    if (["reopen","rebuild"].includes(action)) {
      const result=await db.rpc(action === "reopen" ? "mb_agent_review_reopen" : "mb_agent_review_rebuild",{p_actor:actor.id,p_id:id,p_expected_revision:z.number().int().positive().parse(b.revision)});
      if(reviewConflict(result.error))throw plainError("ACTION_STALE",result.error.message);
      return {action:value(result)};
    }
    if (action !== "resolve_unknown") {
      if (
        current.status !== "proposed" ||
        z.number().int().positive().parse(b.revision) !== current.revision
      )
        throw Object.assign(
          Error(
            "This draft changed or was already reviewed. Reopen it to see its current version.",
          ),
          { code: "ACTION_STALE" },
        );
    }
    if (action === "resolve_unknown") {
      if (current.status !== "unknown")
        throw Error("Only uncertain deliveries can be reconciled");
      const outcome = z.enum(["delivered", "not_delivered"]).parse(b.outcome),
        note = z.string().min(20).max(1000).parse(b.note);
      value(
        await db
          .from("agent_ops_actions")
          .update({
            status: outcome === "delivered" ? "succeeded" : "failed",
            result: { manual_reconciliation: true, outcome, note },
            reviewed_by: actor.id,
            finished_at: iso(),
          })
          .eq("id", id)
          .eq("status", "unknown"),
      );
      await audit(db, actor, "delivery_reconciled", id, { outcome, note });
      return { saved: true };
    }
    if (action === "refresh") {
      if (current.status !== "proposed" || current.kind !== "case_reply")
        throw Error("Only proposed case replies can be refreshed.");
      const revision = z.number().int().positive().parse(b.revision);
      if (revision !== current.revision)
        throw Object.assign(
          Error("This draft changed. Reopen it before refreshing."),
          { code: "ACTION_STALE" },
        );
      const updated = value(
        await db
          .from("agent_ops_actions")
          .update({
            ...(await refreshedCaseDraft(db, current)),
            revision: revision + 1,
            reviewed_by: null,
            reviewed_at: null,
          })
          .eq("id", id)
          .eq("status", "proposed")
          .eq("revision", revision)
          .select("id"),
      );
      if (!updated.length)
        throw Object.assign(
          Error("This draft changed. Reopen it before refreshing."),
          { code: "ACTION_STALE" },
        );
      await audit(db, actor, "draft_refreshed", id);
      return { saved: true };
    }
    if (action === "edit") {
      if (current.status !== "proposed")
        throw Error("Only unreviewed drafts can be edited");
      const edit = z
        .object({
          body: z.string().min(30).max(14000),
          subject: z.string().max(160).optional(),
          title: z.string().max(160).optional(),
          summary: z.string().max(300).optional(),
          language: z.string().min(2).max(50).optional(),
        })
        .parse(b.edit);
      const revision = z.number().int().positive().parse(b.revision);
      if (revision !== current.revision)
        throw plainError(
          "ACTION_STALE",
          "This draft changed. Reload it before editing.",
        );
      const payload = { ...current.payload, ...edit };
      const updated = value(
        await db
          .from("agent_ops_actions")
          .update({
            payload,
            quality: qualityCheck(current.kind, payload),
            revision: revision + 1,
            reviewed_by: null,
            reviewed_at: null,
          })
          .eq("id", id)
          .eq("status", "proposed")
          .eq("revision", revision)
          .select("id"),
      );
      if (!updated.length)
        throw plainError(
          "ACTION_STALE",
          "This draft changed. Reload before editing.",
        );
      await audit(db, actor, "draft_edited", id, {
        content_hash: hash(payload),
      });
      return { saved: true };
    }
    if (action === "approve") {
      await currentActionContext(db, current, config);
      if (!qualityCheck(current.kind, current.payload).pass)
        throw Error("Resolve quality issues before approving");
      if (current.kind === "email" && !config.emailEnabled)
        throw Error(
          "Email delivery is disabled in the worker configuration. Enable it only after reviewing sender and campaign rules.",
        );
    }
    const reviewResult = await db.rpc(config.reviewRenewal ? "mb_agent_review_decide" : "mb_agent_review", {
      p_actor: actor.id,
      p_id: id,
      p_decision: action === "approve" ? "approved" : "rejected",
      p_expected_revision: z.number().int().positive().parse(b.revision),
      p_note: String(b.note || "").slice(0, 1000),
      ...(config.reviewRenewal ? {p_expected_basis:action === "approve" ? z.string().regex(/^[a-f0-9]{64}$/).parse(b.review_basis_hash) : null} : {}),
    });
    if (
      reviewResult.error?.code === "P0001" &&
      (/draft changed/i.test(reviewResult.error.message) || reviewConflict(reviewResult.error))
    )
      throw plainError(
        "ACTION_STALE",
        "This draft changed. Reopen it and review the current version.",
      );
    return { action: value(reviewResult) };
  }
  if (path === "/api/findings") {
    const id = uuid.parse(b.id),
      state = z.enum(["open", "resolved", "muted"]).parse(b.state);
    value(
      await db
        .from("agent_ops_findings")
        .update({ state, owner_id: actor.id })
        .eq("id", id),
    );
    await audit(db, actor, "finding_" + state, id);
    return { saved: true };
  }
  if (path === "/api/sources/defaults") {
    if (b.reviewed !== true)
      throw Error("Review the API permission references before adding sources");
    let added = 0;
    for (const source of DEFAULT_SOURCES) {
      const existing = value(
        await db
          .from("agent_ops_sources")
          .select("id")
          .eq("url", source.url)
          .maybeSingle(),
      );
      if (existing) continue;
      const input = sourcePolicy(
        { ...source, terms_reviewed_at: iso() },
        config.allowedHosts,
      );
      value(await db.from("agent_ops_sources").insert(input));
      added++;
    }
    await audit(db, actor, "default_sources_reviewed", "sources", { added });
    return { saved: true, added };
  }
  if (path === "/api/sources") {
    if (b.action === "toggle") {
      const id = uuid.parse(b.id);
      value(
        await db
          .from("agent_ops_sources")
          .update({ enabled: z.boolean().parse(b.enabled) })
          .eq("id", id),
      );
      await audit(db, actor, "source_toggled", id);
      return { saved: true };
    }
    const input = sourcePolicy(b, config.allowedHosts);
    const result = value(
      await db.from("agent_ops_sources").insert(input).select("id").single(),
    );
    await audit(db, actor, "source_registered", result.id, {
      host: new URL(input.url).hostname,
    });
    return result;
  }
  if (path === "/api/evidence") {
    const id = uuid.parse(b.id),
      status = z.enum(["accepted", "rejected"]).parse(b.status);
    value(
      await db
        .from("agent_ops_evidence")
        .update({ review_status: status, reviewed_by: actor.id })
        .eq("id", id),
    );
    await audit(db, actor, "evidence_" + status, id);
    return { saved: true };
  }
  if (path === "/api/contacts") {
    if (b.action === "suppress") {
      const id = uuid.parse(b.id);
      value(
        await db
          .from("agent_ops_contacts")
          .update({ outreach_allowed: false, suppressed_at: iso() })
          .eq("id", id),
      );
      await audit(db, actor, "contact_suppressed", id);
      return { saved: true };
    }
    const input = contactSchema.parse(b);
    const result = value(
      await db.from("agent_ops_contacts").insert(input).select("id").single(),
    );
    await audit(db, actor, "contact_added", result.id, {
      outreach_allowed: input.outreach_allowed,
    });
    return result;
  }
  if (path === "/api/campaigns") {
    if (b.id) {
      const id = uuid.parse(b.id),
        status = z.enum(["active", "paused", "completed"]).parse(b.status);
      value(
        await db
          .from("agent_ops_campaigns")
          .update({ status, updated_at: iso() })
          .eq("id", id),
      );
      await audit(db, actor, "campaign_" + status, id);
      return { saved: true };
    }
    const input = campaignSchema.parse(b),
      result = value(
        await db
          .from("agent_ops_campaigns")
          .insert(input)
          .select("id")
          .single(),
      );
    await audit(db, actor, "campaign_created", result.id);
    return result;
  }
  if (path === "/api/briefs") {
    const input = briefSchema.parse(b);
    const evidence = value(
      await db
        .from("agent_ops_evidence")
        .select("id")
        .in("id", input.evidence_ids)
        .eq("review_status", "accepted"),
    );
    if (evidence.length !== input.evidence_ids.length)
      throw Error("Use accepted source evidence only");
    const result = value(
      await db.from("agent_ops_briefs").insert(input).select("id").single(),
    );
    await audit(db, actor, "content_brief_created", result.id);
    return result;
  }
  if (path === "/api/ledger") {
    if (b.id) {
      const id = uuid.parse(b.id),
        status = z.enum(["paid", "cancelled"]).parse(b.status),
        note = z.string().min(10).max(1000).parse(b.note);
      value(
        await db
          .from("agent_ops_ledger")
          .update({ status, updated_at: iso() })
          .eq("id", id)
          .eq("status", "open"),
      );
      await audit(db, actor, "ledger_" + status, id, { note });
      return { saved: true };
    }
    const input = ledgerSchema.parse(b);
    const counterparty = value(
      await db
        .from("user_profiles")
        .select("id,is_active,role")
        .eq("id", input.counterparty_id)
        .maybeSingle(),
    );
    if (!counterparty?.is_active)
      throw Error("Choose an active portal counterparty");
    if (input.case_id) {
      const c = value(
        await db
          .from("cases")
          .select("patient_id,shortlisted_hospital_ids")
          .eq("id", input.case_id)
          .maybeSingle(),
      );
      if (!c) throw Error("Case unavailable");
      if (counterparty.role === "patient" && c.patient_id !== counterparty.id)
        throw Error("Patient does not own this case");
    }
    const result = value(
      await db
        .from("agent_ops_ledger")
        .insert({ ...input, created_by: actor.id })
        .select("id")
        .single(),
    );
    await audit(db, actor, "obligation_recorded", result.id, {
      direction: input.direction,
      currency: input.currency,
      amount_minor: input.amount_minor,
    });
    return result;
  }
  if (path === "/api/publications") {
    const id = uuid.parse(b.id);
    value(
      await db
        .from("agent_ops_publications")
        .update({ status: "withdrawn" })
        .eq("id", id),
    );
    await audit(db, actor, "publication_withdrawn", id);
    return { saved: true };
  }
  throw Object.assign(Error("Action unavailable"), { status: 404 });
}
