# Verify the seven agents using actual data

This is a controlled live walkthrough. Do not insert fake clinical requests, bills, partners or contacts into production. A valid empty check proves the empty-input path, not useful output on real work. A draft is not a delivered message; a candidate is not a published provider. Each effect requires its existing named administrator review.

## Live baseline observed

The read-only audit on 19 December 2026 at approximately 08:10 UTC found:

- Worker heartbeat recent and global pause off. Research enabled; finance, enquiries, partners, outreach, content and quality disabled.
- Content job `1181ccd0-8d8c-4a61-8880-2d2ad30ba99a` completed and produced action `370f5aff-c82f-42aa-af18-f123d2dc3a5d`. It is a proposed editorial TEMPLATE, with publication correctly blocked until completion/review. There is no AI-model output claim.
- Three accepted evidence records. Fifteen sources registered. Zero pending provider candidates. Map requests had timeout/502 failures; World Bank had repeated timeouts. Research has persisted per-source progress; it is not an empty checkpoint anymore.
- Outreach: zero active campaigns and zero permitted contacts. No new draft is possible without those inputs.
- Finance: zero eligible consultation/payment obligations. No reminder output should be fabricated.
- Partners: two active ground tasks were inspected in a recent completed run, but there were no new partner enquiries. Only delayed/past-schedule tasks produce a finding.
- Care: an existing queued run has saved findings and one open handoff exists. Quality has a queued job and existing blocked content/source failures to inspect. Disabled agents cannot resume their queued jobs.

This audit did not enable agents, queue work, approve, publish or send anything. It did not read patient message bodies. The configured local Supabase project was inspected through server-only credentials; no keys were printed.

## Deploy the local fixes first

The audit prompted three code fixes: provider failures use hourly/exponential failure backoff rather than waiting a full weekly success-refresh interval; enquiry processing checkpoints each completed case so later slices can skip its database reads; the tick response says `job_incomplete` when the job yielded/failed instead of implying completion. Daily source quotas remain enforced. No migration is required for these three fixes.

Push the files listed in the accompanying chat, let the agents deployment finish, then continue. Existing failed map attempts already have a future next-fetch time. Do not reset `usage_count` or increase source quotas to force repeated calls. To shorten only the old erroneous weekly failure delay, you may run the targeted repair below after deployment:

```sql
-- Optional WRITE, limited to already-failed map sources. Does not reset daily caps.
update public.agent_ops_sources
set next_fetch_at=least(next_fetch_at,now()+interval '1 hour')
where kind='osm_providers'
  and last_error in ('ABORT_ERR','SOURCE_TIMEOUT','PROVIDER_HTTP_502')
  and next_fetch_at>now()+interval '1 hour';
```

External HTTP 502 is not fixed by application code. A failure must remain visible. No endpoint rotation, paid fallback, forged success or quota reset is used.

## Shared check after EACH agent

Use `supabase/verify-seven-agents.sql` in Supabase SQL Editor. Blocks are numbered and read-only. Run blocks separately so the editor does not hide earlier result sets. Block 1 checks connectivity/pause/enabled states, block 2 distinguishes latest queued work from last successful completion, blocks 3-9 test individual agents, block 10 checks output links and errors. SQL stays in the administrator editor, not the product UI.

For one agent at a time: Agent team > Configure > Enabled > Save. If it already has a queued/yielded job, let that job resume; otherwise click Queue run ONCE. It runs at the next available half-hour slot (minutes 7 and 37 UTC). Other eligible jobs can receive turns first. Do not queue repeated duplicates. Inspect the exact run ID in Run history, not an older green row. Wait for succeeded or inspect increasing checkpoint progress. When moving to the next agent, you may leave previous agents enabled for normal operation; expect rotation.

Never directly approve actions or insert payment/clinical state via SQL just to pass verification. The live scheduler may execute already-approved portal actions when you enable processing, so review any approved queue before continuing. Current free mode disables SMTP; do not enable paid services during this walkthrough.

## 1. Research: evidence first, then providers

1. Source registry already has the three reference connectors plus twelve map sources. Inspect errors and due dates; do not register duplicates.
2. Let the existing research job resume. Block 3 shows source progress. A skipped source can be over budget/not due; it is not a fresh fetch success.
3. In Evidence library, open a recent record and Read original. Confirm the content is a real source reference, with source URL and timestamp. Existing evidence can prove previous collection; a newly completed run may have zero changes if sources are unchanged/not due.
4. In Provider review, inspect any new candidates. Zero candidates with timeout/502 is an unverified provider-collection path, not success. Continue only when a source actually returns candidates.
5. To verify doctor discovery, register one permitted official doctor profile/roster source with a current permission review, city and at least two request slots. Add its exact hostname to the agents allowlist and redeploy. The page must contain supported structured Person/medicalSpecialty records. A generic page or Physician practice schema may yield zero. Send a candidate source URL for adapter diagnosis if needed; do not invent profiles.
6. Publish one real, independently checked hospital and one eligible individual doctor through Provider review only if you intend those public listings. Verify identity/branch/registration and duplicates. Confirm the listing on the public directory and provenance at `/provider-data`.

Pass: real fetched evidence/candidates can be opened and their sources checked. Catalogue publication is a separate pass requiring a reviewed real listing. Failed sources or unsupported structured pages remain a reported gap.

## 2. Content: an existing draft is already available

1. Enable Content studio for future runs. You do not need to generate another draft to inspect the one already produced.
2. Open Review inbox and locate content action `370f5aff-c82f-42aa-af18-f123d2dc3a5d`, or open its originating run and click the prepared draft.
3. Block 4 shows a nonzero body length, proposed state, template mode and the completion-required quality issue. Read the text and its evidence links in the UI.
4. Complete it with supported original writing, then Save edit. Review again; editing invalidates prior review and checks must pass. Publish only if this is an article you intend to make public; approval alone is not proof of publication. Inspect the resulting publication record and `/insights/<slug>` after a worker tick.
5. For another run: Evidence library > review suitable records > Content studio > Create brief. Give a real topic/audience/instructions and accepted evidence. Queue once. If you want AI writing rather than a template, follow the existing explicit Groq Free opt-in; no paid key or model upgrade is required or performed here.

Pass: persisted readable draft linked to its job. AI generation and public publication are separate capabilities; neither follows from a template-mode run.

## 3. Care enquiries: use the existing open care work

1. Enable Care enquiries. Its yielded job already exists; do not add another manual duplicate.
2. Run block 7. Inspect the open handoff and waiting conversations through the authorised care workspace. Do not send a new message as a real patient for a test.
3. After a tick, open that run. Per-case checkpoints should advance; findings should link to Care enquiries. Older patient messages can already have deduplicated drafts in Review inbox, so a fresh finding need not create a second reply.
4. Open a reply, verify recipient, current conversation and language. An urgent case should route to a person rather than get an automatic reply. Translate/review non-English drafts when required. Do not approve a real message unless you intend delivery.

Pass: a current waiting conversation/handoff has an appropriate readable finding and any eligible reply can be reviewed. Effect/delivery verification requires a separately intended approval and receipt.

## 4. Partner success: distinguish active from overdue

1. Enable Partner success; queue once only if there is no queued run.
2. Block 8 counts new enquiries and overdue ground tasks. Two active tasks were observed, but active alone does not qualify as overdue.
3. Inspect the actual schedules/statuses in Admin > Transport. If a real task is delayed or its scheduled time has passed while assigned/en route, the run should produce a status-check finding visible in Partner success.
4. If a genuine customer has a new consented service enquiry, check that the run flags it. Reminder drafts require an actual linked partner business and more than four hours waiting. No medical documents are forwarded by this agent.

Pass: eligible actual overdue/new work has a matching finding. If no task/enquiry qualifies, record “no eligible work”; do not change schedules or fabricate customer consent to manufacture output.

## 5. Quality supervisor: use existing blocked content/source failures

1. Enable Quality supervisor and let its queued job resume.
2. Run block 9. The observed incomplete editorial template and repeated source failure are real inputs; no artificial broken job is needed.
3. Open its run and read linked findings. Check that they identify the content requiring review or the unhealthy source. Counts like actions_checked only establish a scan; linked findings establish output.
4. Correct the underlying cause before resolving its finding. Resolving a finding does not itself complete an article or restore an external API.

Pass: real blocked/stale work has a readable finding with useful next action.

## 6. Finance: currently no eligible data

1. Enable Finance watch and queue once if needed. Block 6 shows whether actual records now qualify.
2. The live audit found zero eligible consultations and zero due obligations. A zero-output run is correct for this state and cannot demonstrate a reminder on real debt.
3. When there is an actual documented obligation, use Finance watch > Record obligation with the real counterparty, amount/currency, due date and evidence reference. Do not invent an invoice, mark a paid appointment unpaid, or backdate one for testing.
4. Once genuinely due, queue/run finance. Expect a finding; a receivable can also yield a proposed portal reminder. Inspect the draft before any approval. Gateway reads are disabled in free mode; portal monitoring does not verify gateway settlement.

Pass now: empty-state checking only. Useful finance-output verification remains conditional on a real due obligation or unpaid offered appointment.

## 7. Outreach: currently missing campaign/contact inputs

1. Enable Partnership outreach.
2. Outreach desk > Add contact. Use an actual contact you are authorised to approach, with documented permission. Do not scrape emails or substitute a random hospital inbox.
3. Create a real campaign with a specific goal and matching audience kind (`ngo`, `hospital`, `travel`, `service`, `media` or `other`). Set status Active. A draft campaign does not qualify. Leave country unrestricted or match the stored contact country exactly. In template mode use an English-language contact or get a reviewed translation.
4. Run block 5. At least one active campaign must have eligible_contacts > 0. Check outreach_allowed=true and no suppression.
5. Queue once. Expect drafted=1 (free mode) and an email draft in Review inbox and the originating run. Open it and confirm the intended organisation, topic and no false partnership claim.
6. Email delivery remains disabled. Copying/reviewing a draft proves preparation, not sending; do not enable SMTP for this free verification exercise.

Pass: a readable, personalised draft for a genuinely eligible real contact. With no authorised contact, mark this test blocked by missing data instead of fabricating permission.

## Run the read-only audit again

From `agent-ops`: `node scripts/audit-live-agents.mjs --compact`. It reads local ignored server configuration, prints statuses/counts and no message bodies, and makes no database mutations. Keep the report private because operational UUIDs are included. SQL Editor is the alternative if local credentials are unavailable. Do not paste keys into chat.

Return the seven-row status/output overview from block 2, source error codes, and action quality issues. Keep patient/customer content and contact details out of the shared result. Any failed run needs its exact job ID and error; a locally passing test is not a live pass.
