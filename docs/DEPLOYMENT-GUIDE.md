# MedBridge deployment guide

## Driver shifts and receipts

Apply 202612270001_driver_ledger.sql after 202612260001_driver.sql per [driver rollout](DRIVER-DEPLOYMENT.md). Include driver.json alongside the other ten private states for the staging test. Run supabase/verify-free-operations.sql for read-only checks.

## Driver rollout after 202612250001

Follow [the driver migration, smoke tests and recovery guide](DRIVER-DEPLOYMENT.md). Run node scripts/check-dispatch-browser.mjs for local Arabic and English layout checks.

Target environment: Windows PowerShell 5.1, Node.js 22, Vercel (portal + separate `agent-ops` project), Supabase PostgreSQL/Auth/Storage/Realtime.

## 1. Local verification commands

```powershell
npm test
npx tsc --noEmit
node scripts/test-partner-schedule.mjs
node --test agent-ops/test/provider-discovery.test.mjs
node scripts/check-operations-browser.mjs
npm run build
git diff --check
```

Notes:
- `node scripts/test-partner-schedule.mjs` requires PostgreSQL CLI binaries (`initdb`, `pg_ctl`, `psql`) on `PATH` and spins up an isolated temporary database.
- `node scripts/check-operations-browser.mjs` requires Chrome and runs real local OCR + 4 operation forms against an isolated in-memory fixture server.
- `scripts/check-roles-browser.mjs` requires a disposable HTTPS staging deployment and private Playwright storage state JSONs (`MB_TEST_STATES`, `MB_TEST_PROJECT=disposable`, `MB_TEST_ORIGIN`). Never run against production.

## 2. Database migrations

Forward-only migrations live in `supabase/migrations/`. Migrations through `202612250001_operations.sql` have already been applied to production (confirmed by owner). No new migration is required for the latest hardening, OCR, Care operations UI, condition guides, export, or AI coverage edits.

For any future migration `supabase/migrations/<timestamp>_<name>.sql`:

```powershell
Get-Content -Raw "supabase\migrations\<timestamp>_<name>.sql" | Set-Clipboard
```

1. Paste and run once in Supabase SQL Editor (test on a disposable project first).
2. Run verification SQL (`to_regclass`, `to_regprocedure`, `has_function_privilege('authenticated', ..., 'execute')` must be `false` for service-role RPCs).
3. Check `pg_cron` jobs remain active (`mb-ephemeral`, `medbridge-task-reminders`, `medbridge-patient-reminders`, `medbridge-recovery-reminders`).

```sql
select jobname, schedule, active
from cron.job
where jobname in ('mb-ephemeral','medbridge-task-reminders','medbridge-patient-reminders','medbridge-recovery-reminders')
order by jobname;
```

## 3. Environment variables

Portal (Vercel root project):
- Existing Supabase URL, anon key, service-role key (server-only)
- `GROQ_API_KEY` (server-only)
- `CONSULTATION_CRON_SECRET` (server-only; used by `/api/consultations/reminders`)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (configured; keep private key server-only)
- Optional: `NEXT_PUBLIC_CARE_WHATSAPP`, `AGENTOPS_DASHBOARD_URL`, LiveKit and Razorpay credentials where enabled

Separate `agent-ops` Vercel project:
- `AGENTOPS_ALLOWED_SOURCE_HOSTS` (e.g. `www.ebi.ac.uk,api.worldbank.org,clinicaltrials.gov,overpass-api.de` plus approved official hospital hosts)
- See `agent-ops/FREE-HOSTING.md` and `agent-ops/free.env.example`.

Never commit `.env*` files, storage states, or keys.

## 4. Recovery notes

- If an account removal succeeds in disabling `user_profiles.is_active` but `auth.admin.deleteUser` fails, resolve the Auth/storage ownership issue and click **Retry sign-in removal** in `/workspace/care-services`.
- If a push delivery fails with HTTP `404`/`410`, the worker deletes the stale subscription automatically; other errors retry up to 3 times.
- Always inspect `git status --short` and `git diff --staged` before pushing.

## Capacity and calendar update

Apply supabase/migrations/202612280001_capacity.sql once after all earlier migrations in the target Supabase SQL editor. Copy with `Get-Content -Raw supabase/migrations/202612280001_capacity.sql | Set-Clipboard`. Verify all four results are true before deploying.

```sql
select to_regclass('public.mb_bed_inventory') is not null as beds,
       to_regclass('public.mb_theatre_slots') is not null as slots,
       has_function_privilege('service_role','public.mb_capacity(uuid,jsonb)','EXECUTE') as worker,
       not has_function_privilege('authenticated','public.mb_capacity(uuid,jsonb)','EXECUTE') as isolated;
```

Using disposable staging accounts, register a bed in Care services as a provider owner, block and restore it, then allocate it. Reserve a theatre for an eligible case. Repeat the time with the same team and a different room and expect denial. Verify the patient's notification and Journey schedule, and absence for another patient. Cancel and refresh. Verify shifts and transfer dates in the assigned accounts.

If SQL fails before commit, inspect prerequisites and correct the cause before retrying. After commit keep records intact, revert the app deployment if necessary and repair with a forward migration. Do not rerun the creation script.

## Care records update

After the capacity migration run `Get-Content -Raw supabase/migrations/202612290001_care_records.sql | Set-Clipboard` and apply once in Supabase SQL Editor. All three final results must be true.

```sql
select to_regclass('public.mb_care_records') is not null as records,
has_function_privilege('service_role','public.mb_record(uuid,jsonb)','EXECUTE') as worker,
not has_function_privilege('authenticated','public.mb_record(uuid,jsonb)','EXECUTE') as isolated;
```

Use disposable staging records. Enter an instalment, payment and smaller refund as the accepted hospital. Verify the balance and printed statement as the patient. Check another patient is denied. Record attendance as the programme doctor, then verify the read-only patient view. Mute statement alerts and verify in-app notifications remain. Confirm attempt history on an opted-in private device. Redeploy agent operations separately if hosted outside the web deployment.

Before commit a migration error rolls back the transaction. After commit retain records and use a corrective migration. Revert application deployment if needed. Do not recreate or reset the tables.

## Family access and operations extensions

After 202612290001_care_records.sql, use `Get-Content -Raw supabase/migrations/202612300001_extensions.sql | Set-Clipboard` and run once in Supabase SQL Editor. Confirm all five values before deploying.

```sql
select to_regclass('public.mb_specialist_payments') is not null as payments,
to_regclass('public.mb_provider_reviews') is not null as reviews,
to_regclass('public.mb_consent_events') is not null as consent,
has_function_privilege('service_role','public.mb_extension(uuid,jsonb)','execute') as worker,
not has_function_privilege('authenticated','public.mb_extension(uuid,jsonb)','execute') as isolated;
```

In staging with disposable accounts, grant family progress on a case with an active programme linked to a completed consultation. Verify no write permission until the patient opts in. Enter scores as caregiver and check both inboxes. Revoke and retry a stale form. Check print and current access. Report a completed paid visit as administrator and confirm or dispute as its doctor. Verify another doctor cannot see or act on it. Test fee and accreditation evidence with a disposable provider. Check a closed listing disappears from active results. Try a patient assessment card and an unauthorised invoice request.

Run `node scripts/test-partner-schedule.mjs` with PostgreSQL tools on PATH. The test starts a disposable authenticated localhost database, backs up its synthetic fixture with pg_dump, restores to a separate empty database, compares a payment checksum, row counts, RLS and RPC permissions, and cleans up the fixture. It does not use hosted credentials. A separate protected production recovery exercise must include Auth, storage objects and deployment secrets.

If the migration fails before commit, correct the missing prerequisite and retry. If committed, retain the data, roll back the app if needed and repair with a forward migration. Never rerun the creation script or reset the hosted database.

## Interface languages and feedback

Run `node scripts/ui-copy.mjs` then `node scripts/sync-ops-locales.mjs --strict` to measure missing static keys. Review output/ui-static.json for static text only before using `node scripts/localize-ui.mjs 400` with an approved free Groq account. Rerun sync after generation. No key is needed at runtime for these packs. Run `node scripts/check-notices.mjs` and rebuild both apps. No database change.

## Care planning and operations update

No additional SQL for this increment. Keep the existing schema through 202612300001_extensions.sql. Redeploy the web app and any standalone agent worker. Run node scripts/care-demo.mjs for an offline fixture, then open output/care-demo.html. Run node_modules/.bin/tsx scripts/care-benchmark.ts for synthetic scheduling results. Run scripts/check-roles-browser.mjs only on disposable staging with separate authenticated storage states.

## Coordination release

Apply 202612310001_coordination.sql before deploying the new web application. Run supabase/verify-coordination.sql before release. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

Use scripts/publish-care-tools.ps1 after coordination. The existing consultation reminder worker also checks specialist openings.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

After the care tools migration run scripts/publish-workspace.ps1. See the release checklist and recovery instructions.

## Workspace follow-up

Apply 202701030001_followthrough.sql after 202701020001_workspace.sql before publishing. The new actor checks depend on this migration. See [deployment and role checks](FOLLOWTHROUGH.md).
