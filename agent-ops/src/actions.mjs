import { caseDraftContext } from "./case-context.mjs";
import { assertReviewCurrent, reviewConflict } from "./review-adapter.mjs";
import nodemailer from "nodemailer";
import { value, iso, errorCode, log, runtimeEnv } from "./config.mjs";
import {
  qualityCheck,
  plainError,
  safePublicLink,
  quietHours,
} from "./policy.mjs";
import { signature } from "./engine.mjs";
export async function currentActionContext(db, action, config) {
  await assertReviewCurrent(db, action, config);
  const p = action.payload;
  if (action.kind === "case_reply") await caseDraftContext(db, p);
  const quality = qualityCheck(action.kind, p);
  if (!quality.pass)
    throw plainError(
      "QUALITY_BLOCKED",
      "Draft no longer passes quality checks",
    );
  if (action.kind === "email") {
    const contact = value(
      await db
        .from("agent_ops_contacts")
        .select("*")
        .eq("id", p.contact_id)
        .maybeSingle(),
    );
    const campaign = value(
      await db
        .from("agent_ops_campaigns")
        .select("*")
        .eq("id", p.campaign_id)
        .maybeSingle(),
    );
    if (
      !contact?.outreach_allowed ||
      contact.suppressed_at ||
      campaign?.status !== "active" ||
      (!config.reviewRenewal && signature(campaign) !== p.campaign_signature)
    )
      throw plainError(
        "ACTION_STALE",
        "Contact permission or campaign changed",
      );
    return { contact, campaign };
  }
  if (action.kind === "portal_notification") {
    const profile = value(
      await db
        .from("user_profiles")
        .select("id,is_active,timezone,role")
        .eq("id", p.user_id)
        .maybeSingle(),
    );
    if (!profile?.is_active)
      throw plainError("ACTION_STALE", "Recipient unavailable");
    safePublicLink(p.link, config.portalUrl);
    if (p.context === "partner_enquiry") {
      const lead = value(
        await db
          .from("partner_service_enquiries")
          .select("status,listing_id")
          .eq("id", p.entity_id)
          .maybeSingle(),
      );
      const listing = lead
        ? value(
            await db
              .from("partner_service_listings")
              .select("business_id")
              .eq("id", lead.listing_id)
              .maybeSingle(),
          )
        : null;
      const business = listing
        ? value(
            await db
              .from("partner_businesses")
              .select("owner_id")
              .eq("id", listing.business_id)
              .maybeSingle(),
          )
        : null;
      if (lead?.status !== "new" || business?.owner_id !== p.user_id)
        throw plainError(
          "ACTION_STALE",
          "Partner enquiry is no longer actionable",
        );
    }
    if (profile.timezone && quietHours(profile.timezone))
      return { defer: true };
  }
  if (action.kind === "content_publish") {
    const records = value(
      await db
        .from("agent_ops_evidence")
        .select("id,url,title,content_hash,review_status")
        .in("id", p.evidence_ids),
    );
    if (
      records.length !== p.evidence_ids.length ||
      records.some(
        (r) =>
          r.review_status !== "accepted" ||
          r.content_hash !== p.evidence_hashes?.[r.id],
      ) ||
      p.citations.some(
        (c) => !records.some((r) => r.id === c.id && r.url === c.url),
      )
    )
      throw plainError("ACTION_STALE", "Cited evidence changed");
  }
  if (
    action.kind === "case_reply" &&
    !config.reviewRenewal &&
    Object.hasOwn(p, "consultation_snapshot")
  ) {
    const [c, q] = await Promise.all([
      db
        .from("teleconsultations")
        .select("id,payment_status,workflow_state,starts_at")
        .eq("case_id", p.case_id)
        .order("created_at", { ascending: false })
        .limit(1),
      db
        .from("quotes")
        .select("id,status,is_verified")
        .eq("case_id", p.case_id)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);
    if (
      signature(value(c)[0] || null) !== signature(p.consultation_snapshot) ||
      signature(value(q)[0] || null) !== signature(p.quote_snapshot)
    )
      throw plainError(
        "ACTION_STALE",
        "The case facts used in this draft have changed",
      );
  }
  return {};
}
export async function executeAction(db, config, action) {
  let claimed,
    smtpStarted = false;
  try {
    const checked = await currentActionContext(db, action, config);
    if (checked.defer) return { deferred: true };
    if (
      action.kind === "email" &&
      (!config.emailEnabled ||
        !runtimeEnv(config).SMTP_USER ||
        !runtimeEnv(config).SMTP_APP_PASSWORD)
    )
      return { disabled: true };
    claimed = value(await db.rpc("mb_agent_action_claim", { p_id: action.id }));
    if (!claimed) return { skipped: true };
    // Revalidate after the atomic claim; nothing can be edited once approved.
    const current = await currentActionContext(db, claimed, config);
    if (current.defer) {
      value(
        await db
          .from("agent_ops_actions")
          .update({ status: "approved", lease_token: null, lease_until: null })
          .eq("id", claimed.id)
          .eq("lease_token", claimed.lease_token),
      );
      return { deferred: true };
    }
    if (claimed.kind !== "email")
      return value(
        await db.rpc("mb_agent_portal_effect", {
          p_id: claimed.id,
          p_token: claimed.lease_token,
          p_payload: claimed.payload,
        }),
      );
    const { contact, campaign } = current;
    const settings = value(
      await db.from("agent_ops_settings").select("*").single(),
    );
    const budget = value(
      await db.rpc("mb_agent_reserve", {
        p_kind: "emails",
        p_units: 1,
        p_limit: settings.emails_per_day,
      }),
    );
    const campaignBudget =
      budget &&
      value(
        await db.rpc("mb_agent_reserve", {
          p_kind: "campaign:" + campaign.id,
          p_units: 1,
          p_limit: campaign.daily_limit,
        }),
      );
    if (!budget || !campaignBudget) {
      value(
        await db
          .from("agent_ops_actions")
          .update({ status: "approved", lease_token: null, lease_until: null })
          .eq("id", claimed.id)
          .eq("lease_token", claimed.lease_token),
      );
      return { deferred: true };
    }
    // PostgreSQL cannot make a third-party SMTP acceptance atomic with this check.
    if (config.reviewRenewal) value(await db.rpc("mb_agent_review_guard", { p_id: claimed.id }));
    const address = runtimeEnv(config).SMTP_USER.trim(),
      port = runtimeEnv(config).SMTP_PORT === "587" ? 587 : 465;
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: {
        user: address,
        pass: runtimeEnv(config).SMTP_APP_PASSWORD.replace(/\s/g, ""),
      },
      tls: { minVersion: "TLSv1.2" },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
    });
    const unsubscribe =
      config.appUrl + "/unsubscribe/" + contact.unsubscribe_token;
    const text =
      claimed.payload.body +
      "\n\nMedBridge India\n" +
      config.portalUrl +
      "\nTo stop partnership emails, unsubscribe: " +
      unsubscribe;
    let result;
    try {
      smtpStarted = true;
      result = await transport.sendMail({
        from: { name: "MedBridge India", address },
        to: contact.email,
        subject: claimed.payload.subject,
        text,
        messageId: `<agent-${claimed.id}@${new URL(config.appUrl).hostname}>`,
        headers: { "List-Unsubscribe": `<${unsubscribe}>` },
      });
    } catch (e) {
      const definite = [
        "EAUTH",
        "EENVELOPE",
        "EDNS",
        "ECONNECTION",
        "ECONNREFUSED",
      ].includes(e.code);
      value(
        await db
          .from("agent_ops_actions")
          .update({
            status: definite ? "failed" : "unknown",
            result: {
              code: definite ? "EMAIL_REJECTED" : "EMAIL_OUTCOME_UNCERTAIN",
            },
            finished_at: iso(),
            lease_until: null,
          })
          .eq("id", claimed.id)
          .eq("lease_token", claimed.lease_token),
      );
      return { status: definite ? "failed" : "unknown" };
    } finally {
      transport.close();
    }
    // SMTP acceptance is not inbox delivery. A crash here leaves 'unknown', never an automatic second send.
    value(
      await db
        .from("agent_ops_actions")
        .update({
          status: "succeeded",
          result: { accepted_by_smtp: true, message_id: result.messageId },
          finished_at: iso(),
          lease_until: null,
        })
        .eq("id", claimed.id)
        .eq("lease_token", claimed.lease_token),
    );
    value(
      await db.from("agent_ops_effects").upsert(
        {
          action_id: claimed.id,
          kind: "email",
          result: { accepted_by_smtp: true, message_id: result.messageId },
        },
        { onConflict: "action_id", ignoreDuplicates: true },
      ),
    );
    return { accepted_by_smtp: true };
  } catch (e) {
    const code = reviewConflict(e) ? "ACTION_STALE" : errorCode(e);
    if (claimed) {
      await db
        .from("agent_ops_actions")
        .update({
          status: ["ACTION_STALE", "RECORD_UNAVAILABLE"].includes(code)
            ? "stale"
            : smtpStarted || code === "LEASE_LOST"
              ? "unknown"
              : "failed",
          result: { code },
          finished_at: iso(),
          lease_until: null,
        })
        .eq("id", claimed.id)
        .eq("lease_token", claimed.lease_token)
        .eq("status", "executing");
    } else if (["ACTION_STALE", "RECORD_UNAVAILABLE"].includes(code)) {
      await db
        .from("agent_ops_actions")
        .update({ status: "stale", result: { code }, finished_at: iso() })
        .eq("id", action.id)
        .eq("status", "approved");
    }
    log("action_failed", { id: action.id, code });
    return { error: code };
  }
}
