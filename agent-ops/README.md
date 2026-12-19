# MedBridge Agent Operations

Provider discovery and review-to-catalogue publication are documented in [PROVIDER-DATA-COVERAGE.md](../docs/PROVIDER-DATA-COVERAGE.md). Apply `202612190001_provider_pipeline.sql` before deploying this version: it adds provider sources, private candidate/run-output queues, reviewed catalogue insertion and public provenance. Register discovery sources explicitly in **Provider review**; no hospital/doctor records are silently seeded. New run details link findings, evidence and prepared drafts; older runs may have no linked output snapshots.

For the card-free academic/demo deployment, follow **[FREE-HOSTING.md](FREE-HOSTING.md)**. It deploys the dashboard and bounded Node worker on Vercel with Supabase Cron, enforces shared runtime budgets and uses labelled no-API draft templates. This is the preferred free path; Oracle/Docker hosting is optional. Free-mode email delivery, paid model calls, gateway API reads and the research solver endpoint are disabled. Human review and portal effect guards remain enabled.

An explicit `AGENTOPS_FREE_GROQ=true` opt-in can restore AI drafting using your verified Groq Free organisation, with hard request/input/output/token caps and no paid fallback; see the optional step in the guide. The default ignores model keys and uses templates.

The [hybrid Residual Approval Planner](research/HYBRID-PLANNER.md) adds bounded,
analysis-only continuation planning, an authenticated planning endpoint, a CLI,
and independent HiGHS/Z3 baselines. Run `npm run plan:residual -- --demo` for a
synthetic example. It does not approve or execute live actions. See the
[experiment protocol](research/HYBRID-PROTOCOL.md) and measured results under
`research/results/residual-hybrid/` for claim boundaries and reproduction commands.

An independent dashboard and continuously running worker connected to MedBridge's Supabase database. It has its own package, lockfile, Docker image, CI workflow and runtime configuration. The patient website remains on Vercel. Use an active MedBridge **admin** account to sign in; no new default administrator credentials are created.

## What actually runs

| Agent | Work performed | External changes |
|---|---|---|
| Finance watch | Reads consultation dues, compares pending gateway records, finds refund discrepancies, monitors explicitly recorded receivables/payables | Reviewed portal reminders only; **never** charges, captures, refunds or transfers money |
| Care enquiries | Inspects patient message queues, hospital quote delays and human handoffs; priorities include waiting time and upcoming travel, without nationality weighting | Drafts contextual replies using local case status; admin approval required |
| Partner success | Watches consented service enquiries, business verification queues and delayed transport assignments | Reviewed partner dashboard reminders |
| Source research | Makes bounded requests to permitted sources; stores attributed metadata, source timestamps, hashes and review state | No automatic provider, price, accreditation or treatment changes |
| Partnership outreach | Prioritises active campaigns and prepares personalised NGO/provider/service introductions for explicitly eligible contacts | Every email reviewed separately; sending disabled by default |
| Content studio | Drafts original educational articles from accepted evidence and a written brief | Reviewed articles publish to `/insights`; withdrawal is supported |
| Quality supervisor | Finds failed/stuck work, stale source reviews, blocked drafts and uncertain delivery outcomes | Findings for operators; no self-approval |

Research metadata, country-level expenditure indicators and clinical trial registrations do not verify hospital accreditation, prove a treatment outcome or establish an individual procedure price. No brand partnerships, NGO contacts, discounts or patient stories are fabricated.

## Start locally with Docker

1. Apply `../supabase/migrations/202612060004_agent_operations.sql`, `202612060005_agent_review_versions.sql`, `202612060006_agent_source_budget.sql`, `202612060007_agent_evidence_versions.sql`, then `202612100001_dependency_aware_review_renewal.sql` to the existing MedBridge Supabase project. Apply only migrations not already recorded as applied. These add private, service-only operations tables and SQL functions. They do not replace portal tables. The new migration requires one fresh review of existing approved drafts; it does not certify old approvals retroactively.
2. Run `npm ci` inside `agent-ops` for development/tests. The checked-in font/logo are copies of existing MedBridge assets; `npm run assets` refreshes them from the parent checkout.
3. Copy `.env.example` to `.env`, add the Supabase server credentials and a random session secret. Alternatively, `node scripts/setup-local.mjs` creates an **ignored local** `.env` from the existing portal `.env.local` without printing credentials or overwriting an existing operations environment. That helper selects development HTTP locally; use production HTTPS settings on a host.
4. Start: `docker compose up -d --build`.
5. Open **http://localhost:4100** yourself and sign in with your portal admin email/password. The dashboard is bound to loopback in Compose; it is not a public deployment.
6. In Source registry, review the official API access references and register the connectors. A setup operator can instead run `node --env-file=.env scripts/seed-sources.mjs --reviewed` after reviewing those references. They are not full-text scrapers.

The worker schedules work every 15 seconds, claims at most two jobs per cycle and processes up to ten approved actions afterward. Cadences and priorities are adjustable per agent. Health: `docker compose ps`, `docker compose logs --tail 50 worker`, `GET /health`. The worker health check reads its own recent database heartbeat. `docker compose down` stops the local services without deleting the persistent work in Supabase.

For development without Docker: `npm start` and `npm run worker` in separate processes. `npm run worker:once` runs one bounded cycle. Do not also run a second scheduler unintentionally; replicas are safe but they consume more polling resources.

## Publish independently

`.github/workflows/agent-operations.yml` runs syntax checks, policy/DOM tests and dependency auditing before publishing a separate image to `ghcr.io/<owner>/<repository>/agent-ops`. Tags are `latest` and the full Git SHA. Portal releases are independent. The workflow uses the repository's short-lived `GITHUB_TOKEN`, not Supabase/SMTP credentials. Package visibility and first-use Actions permission depend on the GitHub account settings.

Deploy the two Compose services on an always-on Docker host. Use an HTTPS reverse proxy for the dashboard; keep the worker private. You can build the image there from this folder or replace each `build: .` with the published immutable image tag. Use the **same exact image revision** for dashboard and worker. Do not put database or email secrets in the image, GitHub workflow or browser.

Set on the host:

- `NODE_ENV=production`, `AGENTOPS_APP_URL=https://agents.your-domain`, and `MEDBRIDGE_PORTAL_URL` to your actual portal origin.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` for the same project. The service key stays server-side; treat this worker as privileged infrastructure. Operations tables are not readable/writable directly by public browser roles.
- `AGENTOPS_SESSION_SECRET`: at least 32 random characters. For example: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Rotating it invalidates dashboard cookies.
- `GROQ_API_KEY` and `AGENTOPS_MODEL` for drafting. The default is `openai/gpt-oss-120b`, also used in the existing portal; confirm account model availability rather than assuming every historical model still exists. No patient messages, reports, email addresses or credentials are sent to the model. Public evidence, business briefs and contact names/organisations are used for their authorised drafting purpose.
- Optional read-only `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` for the same payment account and test/live mode as the portal. Without them the due queue still works and the console reports reconciliation as unconfigured.
- To send reviewed outreach, set `AGENTOPS_EMAIL_ENABLED=true`, `SMTP_USER` and the same Gmail account's `SMTP_APP_PASSWORD`, optionally `SMTP_PORT=587` (465 is default). Review Gmail's account limits; a free Gmail sender is unsuitable for bulk publicity. The console's daily cap defaults to 20, plus each campaign's cap. The worker app URL must be externally reachable for unsubscribe links before enabling email.

Finally set **`AGENTOPS_DASHBOARD_URL=https://agents.your-domain` in Vercel** and redeploy the portal. `/admin/agents` then links to the independent console. The portal's published insights read the same reviewed publication table without exposing operations data. A Docker host/domain is required to claim a public dashboard deployment; a built/published image alone is not a running public service.

A ready-to-use HTTPS stack is included as `compose.production.yaml` and `Caddyfile`. Point the hostname's DNS to the Docker host, allow inbound ports 80/443, set `AGENTOPS_DOMAIN` to the hostname, `AGENTOPS_APP_URL` to the matching HTTPS origin, `NODE_ENV=production`, `HOST=0.0.0.0` and `PORT=4100`. Set `AGENTOPS_IMAGE_TAG` to a published Git SHA. Run `docker compose -f compose.production.yaml pull` and `docker compose -f compose.production.yaml up -d`. Caddy handles HTTPS and forwards to the private dashboard service; the worker has no inbound public port. If the GHCR package is private, authenticate Docker using an account permitted to pull that package. Keep the Caddy data volume so certificates survive restarts. Do not run both the local and production Compose stacks against the same host ports.

For a guided first deployment, see [HOSTING.md](HOSTING.md). The production environment helper generates a separate session secret and never prints credentials.

## Understanding the review inbox

A **case reply** posts an administrative message into the patient's case conversation as a coordinator reply; it is not an email or a medical opinion. `care_team` means the question needs care coordination. Priority is an operational score out of 100, not a diagnosis or assessment of clinical severity. Automated checks do not replace the reviewer.

Opening a review resolves the current recipient and case. Missing records are shown as unavailable. Changed appointment/quote facts block approval. Use **Refresh case draft** to explicitly replace the old draft, then review the new text and revision. Closed, answered and emergency conversations cannot be refreshed. Editing or refreshing never sends a message; approval is version-bound and the worker checks the context again. Reject obsolete drafts to retain an audit trail without delivery.

Reviews now show the current evidence, changed fields, expiry, linked actions and shared conditions. Approval carries the evidence token displayed in that review. A concurrent relevant change rejects that approval and requires reopening the screen. Irrelevant fields preserve existing approvals. **Link related reviews** couples their evidence; an optional combined estimate ceiling checks the sum of the selected drafts' USD estimates without reserving or moving money. Review history retains earlier decisions. **Queue replacement draft** retires an email/article draft and queues a targeted replacement using the existing model budget; the replacement starts without approval or links. **Reopen for review** recovers a stale draft. Source eligibility still controls whether it can be refreshed or approved.

The worker fails closed until the new migration is present. Deploy dashboard and worker together, after pausing work and applying the migration; see [research/REVIEW-RENEWAL.md](research/REVIEW-RENEWAL.md) for the protocol, correctness assumptions, tests, benchmark, deployment and rollback instructions. Portal effects are checked atomically inside PostgreSQL. SMTP has a final dispatch-time check and retains uncertain-delivery handling; it is not a distributed transaction.

Reproduce locally without model calls or external messages:

```powershell
cd agent-ops
npm test
npm run check
npm run demo:reviews
npm run benchmark:reviews
npm run test:review-db
```

The database test needs local PostgreSQL binaries (`initdb`, `pg_ctl`, `psql`, `createdb`, `dropdb`). It creates a disposable loopback-only test cluster/database under the repository's ignored `.tmp`, destroys its database and stops its server. It never reads `.env` or contacts Supabase. If PostgreSQL binaries are outside PATH, set `REVIEW_TEST_PG_BIN` to their directory. CI runs the same database and two-connection race checks.

**Open portal** requires an administrator sign-in on the main website, independently of the agent console. It checks the record before opening it and displays a useful message for missing records or another signed-in role.

## Sources and permitted collection

The default connectors use [Europe PMC's documented REST API](https://europepmc.org/RestfulWebService), [World Bank's Indicators API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation) and [ClinicalTrials.gov's API](https://clinicaltrials.gov/data-api/about-api). Default limits: Europe PMC 4 requests/day, others 1/day, max 40 records/request. Defaults collect short metadata rather than copyrighted articles or provider photographs. Attribution, year, original URL and review status travel with the evidence.

For a custom official website, add its exact hostname to `AGENTOPS_ALLOWED_SOURCE_HOSTS` on the server/worker, then register the URL, a permission reference, a reason for reuse and a content selector. HTML requests require a readable, permitting `robots.txt`; permission must still be established separately. HTML collection reserves two request slots, one for robots.txt and one for content, before either request is made. Source reviews expire after 90 days. The collector does not solve CAPTCHAs, log in, bypass blocks, rotate proxies or follow redirects. Hosts are resolved and pinned to public network addresses; private/metadata endpoints are denied. Body size and network timeout limits are enforced. 429s and fetch failures back off; failed attempts consume a reserved source cycle. A changed selector/schema becomes an explicit error.

Hospital verification, credentials and price collection require specific permitted official sources and human review. NGO contact eligibility and permission must be entered deliberately; the worker does not harvest email addresses for unsolicited mail.

## Reliability and operator recovery

- Jobs are durable SQL rows. Scheduler bucket keys avoid duplicate scheduling. `FOR UPDATE SKIP LOCKED` claims and lease tokens prevent workers from owning the same job; heartbeats extend leases. Failed work backs off and eventually stops after its bounded attempts. Operators can retry failed jobs or cancel queued jobs.
- Completed steps checkpoint. Deterministic action keys survive run retries. A crash after model generation can cause another bounded model call, but cannot create a second action with the same identity. Daily model reservations include conservative input/output overhead and are not refunded on provider failures.
- Approvals are tied to the draft revision. Editing increments it and recomputes quality checks. A stale browser cannot approve different text. Execution rechecks current recipient eligibility, the current case/payment state, source review and administrator status.
- Portal notifications/replies/publications and their effect receipts commit in one database transaction. Receipts make replay idempotent. The agent does not mark a payment as paid based on an LLM or guessed amount.
- **SMTP is not exactly-once delivery.** A worker crash or uncertain SMTP response leaves `unknown`, never an automatic second send. Check provider logs and record delivered/not-delivered with a reason. An accepted SMTP message is labelled acceptance, not proof of inbox delivery.
- Contacts can be suppressed by an operator or an explicit unsubscribe confirmation. The worker checks suppression and active campaign state again before dispatch. Paused/edited campaigns invalidate earlier email drafts. No automatic follow-up sequences are sent.
- Source text and case content cannot issue commands or select arbitrary tools. Only public/approved evidence enters drafting. Case routing is local and operational, and urgent flags route to a person. Non-English patient preferences require a translated/reviewed draft before approval.
- Findings retain history; operators resolve/mute them. Reappearance updates last-seen evidence but does not silently reopen a deliberately resolved record. Large scans stop at a documented bound of 5,000 rows per work stream and fail visibly; shard the workload before operating beyond this limit. Dashboard lists paginate 50 rows.
- Global pause stops new claims and approved dispatch; in-flight work can finish. Payment review is deliberately separate from the existing payment/refund executor so two systems cannot independently move the same money.
- Back up operations tables with the existing database. Use the same restore point for jobs, action receipts and portal effects. Table-level RLS and server role checks are not a substitute for safeguarding the service-role key. For a larger organisation, provision dedicated restricted DB credentials and isolate this worker network.

## Verification

`npm test` covers policy, private-address rejection, source schemas, source limits, session tampering, quiet hours, quality gates, local enquiry routing, frontend DOM behaviour, escaped untrusted text, recipient review and draft revision submission. `npm run check` checks server/worker/script syntax.

`node scripts/verify.mjs` creates synthetic admin/patient accounts, authenticates the real dashboard, checks origin and role enforcement, checkpoint ownership, concurrent budgets and exactly-once portal effects, records/cancels a synthetic obligation, and checks unsubscribe. It removes those accounts and fixtures. No emails or payments are attempted.

After collecting source records, `node --env-file=.env scripts/verify-model.mjs` makes real model requests using public evidence and a synthetic NGO contact, verifies citation linkage and personalised drafts, then removes its fixtures and returns the evidence to pending review. It consumes model budget but sends/publishes nothing. Run it without another worker drafting at the same time.

See [RESEARCH.md](RESEARCH.md) for the production patterns and dashboard research behind this implementation.
