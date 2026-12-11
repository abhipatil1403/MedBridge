# Deploy the agents without an Oracle account or payment card

This is the preferred academic/demo deployment. The existing website stays on Vercel, the operations dashboard becomes a second Vercel project from this repository, and Supabase Cron calls its protected Node function. No VM, Docker host, purchased domain, Vercel Cron subscription or payment verification is required by this implementation. Stay on the providers' Free/Hobby plans; if a provider asks for an upgrade or card, stop rather than accepting it.

The Node worker is NOT deployed inside Supabase Edge Functions. Secure source requests use pinned DNS and Node HTTPS, and the existing operational code uses Node libraries. Supabase's 2-second CPU / 150-second Free wall-clock limits make a direct port a poor fit. Supabase's supported `pg_cron` + `pg_net` integration calls the bounded Vercel Node endpoint directly; an extra forwarding Edge Function would add usage without doing useful work.

## What works, and the deliberate free-mode differences

- Finance, care enquiries, partner success and quality monitoring run from the existing portal data and propose reviewed portal actions. No payment capture/refund/transfer is introduced. External gateway comparisons are disabled; recorded portal payment/obligation monitoring continues.
- Research uses the same source allowlist, public-address pinning, terms review and source budgets. Free mode stores at most five records from each fetched bounded source sample. An operator must register/review the sources first. It does not scrape provider prices or fabricate evidence.
- Outreach prepares personalised administrative introduction templates for permitted English-language contacts and active campaigns. No model/API call and no automatic SMTP delivery. Other languages require translation and review; they fail visibly rather than sending English incorrectly. You can copy the reviewed text for manual use outside this system.
- Content creates an evidence-linked **editorial template**, explicitly labelled as such. An editor must finish the text before quality checks allow approval/publication. It is not a generated medical article or a claimed synthesis of study findings. Existing approval, evidence-renewal and publication guards still apply after editing.
- All seven agents are deployed, but no-work/blocked results are legitimate. Content needs accepted evidence and a queued brief; outreach needs eligible contacts/campaigns. This does not promise paid-model output for free.
- The research optimizer endpoint is disabled on free hosting. Its local CLI and local/Docker mode remain available; live operational review is unaffected.

AI drafting can be enabled separately using the explicit Groq Free opt-in below. No provider account plan is discoverable from an API key: you must verify that organisation remains on Free with no payment method. Without that confirmation, keep template mode.

## Limits enforced by the implementation

| Control | Value |
|---|---|
| Cron calls | At minutes 7 and 37 each hour: 48/day, about 1,440 per 30 days |
| Actual accepted worker invocations | At most one per UTC half-hour slot, one global lease, 48/day |
| Per invocation | One job; at most one successful reviewed portal action, checking up to five candidates to skip deferred ones |
| Automatic agent cadence | At least six hours per agent, or its configured longer interval |
| Fairness | Least-recently-started agent first; low-priority content/research cannot be continuously displaced by finance |
| Working slice | Cooperative yield after 25 seconds; work I/O aborted after 30 seconds; Vercel hard function duration 45 seconds |
| Daily worker wall allowance | Reserve 45 seconds before each accepted run, maximum 2,160 seconds/day; settle measured elapsed time, retain full reservation after a killed/lost invocation |
| Daily worker CPU accounting | Reserve 2,000 ms/run, then charge measured process CPU; stop admitting work at 120,000 ms/day |
| Database size admission guard | Stop accepting worker ticks at 400 MiB database size |
| Telemetry | Prune up to 1,000 events older than 14 days each tick, worker rows older than two days, usage rows older than 14 days |
| Paid integrations | SMTP/gateway ignored; model key ignored unless `AGENTOPS_FREE_GROQ=true` explicitly opts in to your verified Groq Free account |
| Optional Groq Free drafting | At most 8 requests/day, one/minute, 48,000 reserved tokens/day or the smaller operator budget, 5,000 input bytes and 1,200 output tokens/request; no paid fallback |

At 2 GB allocated function memory, even 48 full 45-second invocations/day correspond to about 36 GB-hours per 30 days for the worker, before startup/cleanup/account-wide overhead. CPU is measured after execution, so its admission limit is not an OS-level preemption limit. A single run can overshoot its CPU reservation; subsequent runs then stop. Dashboard traffic, cold starts, failed authentication requests, the existing website and other projects are NOT covered by these worker-only counters.

No application code can guarantee all account-wide free quotas for arbitrary traffic. Check both providers' usage dashboards, keep the account on its free plan, and stop the schedule if usage grows. Supabase Free also has 500 MB DB storage, 5 GB egress, and inactivity pausing; Vercel Hobby is for personal/noncommercial use. This setup is for the academic project/demo, not a promise of unrestricted commercial production hosting or an uptime SLA. Do not buy a plan to bypass a free quota.

Existing approval/audit/action/evidence records are NOT silently deleted for storage. The 400 MiB guard therefore requires an operator to review storage growth. Cron history is separate from application event retention; inspect/clean it using the Supabase dashboard if it grows. Stopping local Docker workers is required: an old worker does not obey these new serverless budgets.

## 1. Publish the code

Run from the repository root in PowerShell. `agent-ops` includes the earlier server/HTTP-handler extraction and research module dependencies; push them together so the dashboard can build. Ignored environment files and `node_modules` must not be staged.

```powershell
git add agent-ops .github/workflows/agent-operations.yml supabase/migrations/202612110001_agent_free_runtime.sql supabase/agent-free-schedule.sql src/app/api/workspace/system/route.ts
git diff --cached --name-only
git commit -m "feat: deploy bounded agent operations on Vercel with Supabase scheduling"
git push origin main
```

Check the staged list before committing. Do not use `git add -f` for environment files. Existing unrelated working-tree changes are not required for this deployment. GitHub verify should pass; the Docker publish job may continue publishing images but those images are not needed by this hosting path.

## 2. Apply only missing Supabase migrations

Open the EXISTING MedBridge Supabase project, SQL Editor. Do not create a second database or replace portal tables. If the operations migrations were already applied, do not rerun them. Required sequence:

1. `202612060004_agent_operations.sql`
2. `202612060005_agent_review_versions.sql`
3. `202612060006_agent_source_budget.sql`
4. `202612060007_agent_evidence_versions.sql`
5. `202612100001_dependency_aware_review_renewal.sql`
6. **`202612110001_agent_free_runtime.sql`** (new)

Use the project's migration history and existing tables to determine what is already applied. When using Supabase CLI, first link and reconcile the existing history; do not blindly run `db push` against an unreconciled live project. For a manual SQL Editor deployment, open the required file, paste its entire content and run it once. The new migration creates server-only runtime controls; it does not automatically start Cron or approve anything.

Readiness query after applying the migrations:

```sql
select public.mb_agent_review_health();
select day, runs, reserved_ms, cpu_ms, lease_until
from public.agent_ops_free_runtime;
```

The health result must report version 1. Keep the global system paused while completing deployment if another worker was running. Stop the old local/Docker worker before enabling the new schedule.

## 3. Generate two independent secrets locally

Run this command twice, once for each secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save one as `AGENTOPS_SESSION_SECRET`, the other as `AGENTOPS_CRON_SECRET`. Do not paste them in chat or commit them. Keep your Supabase service-role key private too.

## 4. Create the Vercel agents project

1. In your existing Vercel personal/Hobby account, choose Add New > Project and import the same MedBridge GitHub repository.
2. Give it a distinct name, for example `medbridge-agent-ops`.
3. Set **Root Directory to `agent-ops`**, Framework Preset **Other**, Node.js **22.x**. The checked-in `agent-ops/vercel.json` sets the build command and `public` output directory. Do not deploy the repository root as this second project.
4. Enable Fluid Compute if the console offers that setting. The checked-in function limits are 45 seconds, below the documented Hobby maximum with Fluid Compute.
5. Add the following environment variables for **Production only**, taking values from `free.env.example`:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | Existing project's HTTPS API URL |
| `SUPABASE_ANON_KEY` | Existing project's public/anon API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Existing project's server service-role key |
| `AGENTOPS_APP_URL` | The exact production agents origin, e.g. `https://medbridge-agent-ops.vercel.app` |
| `MEDBRIDGE_PORTAL_URL` | Your existing main website origin |
| `AGENTOPS_SESSION_SECRET` | First generated secret |
| `AGENTOPS_CRON_SECRET` | Second generated secret |
| `AGENTOPS_FREE_MODE` | `true` |
| `AGENTOPS_DRAFT_MODE` | `template` |
| `AGENTOPS_EMAIL_ENABLED` | `false` |

6. Initially leave all model/SMTP/gateway credentials out. The optional Groq Free step below is the only model opt-in. `NODE_ENV=production` is set by Vercel.
7. Deploy. If Vercel assigns a different production URL, correct `AGENTOPS_APP_URL` and redeploy. It must be an HTTPS origin without a path; this is the allowed browser origin for login/mutations.
8. If Vercel Deployment Protection protects the production URL, allow public access to this production deployment so Supabase can call it. Keep application authentication in place: dashboard APIs require an active admin login, and `/api/tick` requires the separate bearer secret. Do not share bypass tokens or disable application authorization.

Do not add production secrets to untrusted Preview deployments. This configuration is independent of the main Next.js website; its existing deployment settings remain unchanged.

## 5. Confirm the dashboard before scheduling

Open `https://YOUR-AGENTS-PROJECT.vercel.app/health`. It should return status `ok` after the required tables exist. Sign in at the project root using an existing active MedBridge **admin** account, including its enrolled MFA if applicable.

The health URL alone checks database reachability, not the complete worker configuration. Keep going through the controlled tick and Run history checks below.

In System controls, the pause control still works. Unpause only when ready to process real jobs. Email remains disabled even if a stored email budget is nonzero. The dashboard should show **No-API draft templates** as configured. `Queue run` queues work; it does not start an unbounded background process or bypass quotas.

## 6. Store the scheduler secrets in Supabase Vault

In Supabase Vault, create two named secrets:

- `medbridge_agents_url`: exact production agents origin without a trailing slash, e.g. `https://medbridge-agent-ops.vercel.app`.
- `medbridge_agents_cron_secret`: the same value as Vercel's `AGENTOPS_CRON_SECRET`.

Only the cron bearer secret goes into the outbound request; the Supabase service-role key stays on Vercel. Use the Vault UI rather than embedding secret values in a committed SQL file. The checked-in scheduler script accepts a simple production `.vercel.app` hostname; custom domains are not required or purchased.

## 7. Enable the schedule

In SQL Editor, paste and run **`supabase/agent-free-schedule.sql`**. It enables the required extensions, checks the Vault values, and installs one named schedule. Rerunning it replaces that named schedule rather than multiplying it.

```sql
select jobid, jobname, schedule, active
from cron.job where jobname='medbridge-agents-free';
```

Expect schedule `7,37 * * * *`. Cron runs on the server; your laptop can be off. All quotas use UTC. The schedule's minute offsets are the same across timezones; in India this means runs at minutes 7 and 37 too because the +30-minute offset swaps their order.

For one immediate controlled call from SQL Editor, use:

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name='medbridge_agents_url') || '/api/tick',
  headers := jsonb_build_object(
    'Content-Type','application/json',
    'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='medbridge_agents_cron_secret')
  ),
  body := '{}'::jsonb,
  timeout_milliseconds := 45000
);
```

The returned integer is a queued HTTP request ID, NOT proof the job succeeded. Inspect the response:

```sql
select id, status_code, timed_out, error_msg, content
from net._http_response order by created desc limit 5;
```

`200` with `processed`/`idle` means the endpoint ran; `skipped` can mean paused, duplicate half-hour, busy, quota or database-size guard. `401` means the bearer secrets differ. `503` requires checking Vercel logs/migrations. A Vercel login/protection page means production Deployment Protection is blocking the scheduler. Cron's own successful SQL status only proves that the HTTP request was queued.

## 8. Connect the main portal

In the EXISTING website's Vercel project, set Production variables:

```text
AGENTOPS_DASHBOARD_URL=https://YOUR-AGENTS-PROJECT.vercel.app
AGENTOPS_RUNTIME=scheduled
```

Redeploy that website. `/admin/agents` should open/link to the new dashboard. These values contain no secret. The runtime flag lets the main portal assess a half-hourly heartbeat instead of expecting a continuously running worker.

## 9. Verify all agents against real inputs

1. Check Run history after the controlled tick: one agent should have processed real data, or have an explicit failed/blocked/no-work result. Inspect step history; no seeded success rows are used.
2. Verify every desired agent is enabled under Agent team. Each queued agent gets a turn over successive ticks. Seven initial jobs can take about 3.5 hours on the conservative half-hour cadence; do not queue many manual duplicates to speed it up.
3. In Source registry, choose **Review official API connectors**. Read the access/reuse references and approve registration. Queue Source research; records will appear as pending evidence. Accept only appropriate records after review.
4. For content, create a brief using accepted evidence, then queue Content studio. Complete the resulting labelled editorial template, review the evidence and only then approve publication. An untouched template must be blocked.
5. For outreach, add a contact with documented permission and an active campaign. Queue Partnership outreach. It prepares a template; sending/approval-for-delivery remains unavailable in this no-SMTP mode.
6. Finance/enquiries/partners/quality need relevant portal records. Empty queues are valid results. Do not create fake patients or bills simply to make the dashboard appear busy.
7. Review any proposed portal action carefully. Only a named admin approval permits the existing worker/database effect path, which rechecks current facts. Verify the effect in the target portal and its action receipt. Do not approve real patient messages as a test unless you intend delivery.

```sql
select id, status, heartbeat_at from agent_ops_workers where id='serverless';
select agent_id, status, error_code, started_at, finished_at
from agent_ops_jobs order by created_at desc limit 20;
select day, runs, reserved_ms, cpu_ms, lease_until from agent_ops_free_runtime;
```

Repeated `SERVERLESS_YIELD` means progress is being sliced. If no progress occurs or a run keeps failing, inspect its step and data size; this is not proof that arbitrary large workloads fit the free plan. `scheduled` means the last slice finished and another is expected; it is not a continuously running process.

## 9a. Optional: enable actual AI drafts on Groq Free

This restores model-written content and outreach drafts without changing the hosting setup. It is optional; the default template mode uses no model API at all.

1. Open the [Groq console](https://console.groq.com/), choose/create a Free organisation and verify its billing page says **Free** with no payment method. Do not upgrade to Developer or attach a card. If signup offers only a paid option, retain template mode.
2. Create an API key for that Free organisation. In the agents Vercel project's Production variables set `GROQ_API_KEY` to that key and `AGENTOPS_FREE_GROQ=true`; redeploy. This explicit flag overrides template mode. No other credentials are enabled.
3. In System controls set the daily model token budget to **30,000** or less. The server additionally caps it at 48,000 regardless of the operator setting, and caps requests at 8/day and one/minute. Outreach/content prepare at most one new draft each per job in free mode.
4. Use one or two short accepted evidence records per brief, with total structured prompt below 5,000 bytes. Longer prompts fail visibly instead of consuming an unrestricted allowance. The model is pinned to `openai/gpt-oss-120b` with at most 1,200 completion tokens.
5. Queue one content/outreach run and inspect the quality checks. AI drafts still require named human approval. Emails are still not sent by this setup. A 429, timeout, insufficient evidence or budget exhaustion stays visible; no paid fallback is selected and no API key is rotated to evade limits.
6. Monitor your organisation's [current limits](https://console.groq.com/docs/rate-limits) and usage. These are organisation-wide, so other apps sharing the key can exhaust them. The application cannot check whether an API key's owner has switched the provider account to paid; keeping that account on Free is your billing safeguard. Set `AGENTOPS_FREE_GROQ=false` and redeploy to return to templates.

Only public source evidence and business introduction briefs enter the model; patient records remain excluded. No live model call was made during implementation/testing; provider availability and response quality require this controlled live check.

## 10. Stop or recover without paying

Stop the schedule:

```sql
select cron.unschedule('medbridge-agents-free');
```

Also pause System controls to stop new claims and approved dispatch. Work/review history remains. To resume, fix the cause, unpause, and rerun the scheduler script. If a function was killed, its job lease expires and the next claim recovers it. Portal effects remain guarded/idempotent; uncertain external delivery is never automatically retried. No SMTP is enabled here.

Rotate the cron secret in BOTH Vercel and Vault if exposed, then redeploy Vercel. Rotating the session secret signs out existing dashboard sessions. If free quotas are exhausted, stop/wait/reduce workload; do not upgrade automatically. Free-provider policy and capacity can change.

## Verification performed locally

Use `npm test` and `npm run check` inside `agent-ops`. `npm run test:review-db` runs the new migration, quota/permission/fairness/yield checks and the existing two-connection review race checks in a disposable LOCAL PostgreSQL database. It never loads `.env` or contacts live Supabase. If Windows reserves the default port, set `REVIEW_TEST_PG_PORT=15439` (PowerShell: `$env:REVIEW_TEST_PG_PORT='15439'`) before the command.

These tests do not establish that your live credentials, Vercel routing or Supabase Cron are deployed. The live checks in steps 5-9 are required after you configure the accounts. No paid API calls or external messages are needed for local verification.

References checked 11 December 2026: [Supabase scheduled functions / pg_net](https://supabase.com/docs/guides/functions/schedule-functions), [Supabase Cron](https://supabase.com/docs/guides/cron), [Supabase Free pricing](https://supabase.com/pricing), [Supabase function limits](https://supabase.com/docs/guides/functions/limits), [Vercel function limits](https://vercel.com/docs/functions/limitations), [Vercel Hobby](https://vercel.com/docs/plans/hobby).
