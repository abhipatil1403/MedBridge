/** Uses public evidence and a synthetic business only. Produces drafts, never sends/publishes. */
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { configuration, database, value, iso } from "../src/config.mjs";
import { content, outreach } from "../src/agents.mjs";
import { RunContext } from "../src/engine.mjs";
if (!process.env.GROQ_API_KEY)
  throw Error("Configure GROQ_API_KEY to verify live drafting.");
const config = configuration(),
  db = database(config),
  tag = "AGENT-MODEL-QA-" + Date.now(),
  jobs = [],
  ids = {};
let evidence;
const settings = value(
  await db.from("agent_ops_settings").select("*").single(),
);
async function context(agent) {
  const token = randomUUID(),
    job = value(
      await db
        .from("agent_ops_jobs")
        .insert({
          agent_id: agent,
          dedupe_key: tag + ":" + agent,
          priority: 50,
          status: "running",
          attempts: 1,
          lease_token: token,
          lease_until: new Date(Date.now() + 120000).toISOString(),
        })
        .select("*")
        .single(),
    );
  jobs.push(job.id);
  return new RunContext(db, config, job, settings);
}
try {
  evidence = value(
    await db
      .from("agent_ops_evidence")
      .select("*")
      .eq("metadata->>type", "health_indicator")
      .eq("review_status", "pending")
      .limit(1),
  )[0];
  if (!evidence) throw Error("Collect a World Bank indicator record first.");
  value(
    await db
      .from("agent_ops_evidence")
      .update({ review_status: "accepted" })
      .eq("id", evidence.id),
  );
  const brief = value(
    await db
      .from("agent_ops_briefs")
      .insert({
        title: "Understanding country-level health expenditure data",
        audience: "Patients researching the practical cost of care",
        instructions:
          "Explain what a country-level out-of-pocket expenditure share means. Do not infer a hospital procedure price. Discuss year limitations and why an itemised hospital quote is still necessary. This is a synthetic verification draft; it must not be published.",
        evidence_ids: [evidence.id],
        priority: 100,
      })
      .select("id")
      .single(),
  );
  ids.brief = brief.id;
  const article = await content(await context("content"));
  assert.equal(article.drafted, 1);
  const articleAction = value(
    await db
      .from("agent_ops_actions")
      .select("status,quality,payload")
      .eq("dedupe_key", "content:brief:" + brief.id)
      .single(),
  );
  assert.equal(articleAction.status, "proposed");
  assert.ok(articleAction.quality.pass, JSON.stringify(articleAction.quality));
  assert.ok(articleAction.payload.citations.some((c) => c.id === evidence.id));
  const contact = value(
    await db
      .from("agent_ops_contacts")
      .insert({
        name: "Synthetic Programme Coordinator",
        organization: tag,
        email: tag.toLowerCase() + "@example.invalid",
        kind: "ngo",
        country: tag,
        language: "English",
        permission_reference: "Synthetic test only. No email may be sent.",
        outreach_allowed: true,
      })
      .select("id")
      .single(),
  );
  ids.contact = contact.id;
  const campaign = value(
    await db
      .from("agent_ops_campaigns")
      .insert({
        name: tag,
        goal: "Prepare a neutral introduction about the care coordination workspace. Invite a conversation about patient support. No medical promises, discount offers or claim of an existing partnership.",
        audience_kind: "ngo",
        country: tag,
        priority: 100,
        status: "active",
      })
      .select("id")
      .single(),
  );
  ids.campaign = campaign.id;
  const mail = await outreach(await context("outreach"));
  assert.equal(mail.drafted, 1);
  const draft = value(
    await db
      .from("agent_ops_actions")
      .select("status,quality,payload")
      .eq(
        "dedupe_key",
        `outreach:campaign:${campaign.id}:contact:${contact.id}`,
      )
      .single(),
  );
  assert.equal(draft.status, "proposed");
  assert.ok(draft.quality.pass, JSON.stringify(draft.quality));
  assert.equal(draft.payload.contact_id, contact.id);
  console.log(
    JSON.stringify({
      publicEvidenceDraft: "passed",
      citedEvidenceMatches: true,
      personalisedOutreachDraft: "passed",
      emailsSent: 0,
      articlesPublished: 0,
    }),
  );
} finally {
  if (jobs.length) {
    const a = value(
      await db.from("agent_ops_actions").select("id").in("job_id", jobs),
    );
    if (a.length)
      value(
        await db
          .from("agent_ops_actions")
          .delete()
          .in(
            "id",
            a.map((x) => x.id),
          ),
      );
    value(await db.from("agent_ops_jobs").delete().in("id", jobs));
  }
  if (ids.brief)
    value(await db.from("agent_ops_briefs").delete().eq("id", ids.brief));
  if (ids.campaign)
    value(await db.from("agent_ops_campaigns").delete().eq("id", ids.campaign));
  if (ids.contact)
    value(await db.from("agent_ops_contacts").delete().eq("id", ids.contact));
  if (evidence)
    value(
      await db
        .from("agent_ops_evidence")
        .update({ review_status: "pending", reviewed_by: null })
        .eq("id", evidence.id),
    );
  console.log("Synthetic model fixtures removed; evidence returned to review.");
}
