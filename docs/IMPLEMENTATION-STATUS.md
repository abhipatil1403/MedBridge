# MedBridge implementation status

Baseline commit `54af723` plus the local driver and interface changes described below.

## Pending rollout after 54af723

Driver shift offers, acceptance, transfer-linked INR fees, disputes and receipts require 202612270001_driver_ledger.sql. Browser push checks the signed-in subscription and supports retry. All local dictionaries contain the 1,188 catalogued keys. Raw interface copy and dynamic messages outside that catalogue still require review. Production has not been checked.

## Changes since ccece1a

- Waves 2 and 3 added condition pathways, journey planning, provider data checks, ward occupancy, rehab tracking, partner performance, finance estimates and a security summary.
- Waves 4 and 5 added calendar actions, recorded fees, quote draft copying, listing import and integration readiness. See [inventory](FEATURE-INVENTORY.md) for entry points.
- Local follow-up adds restricted driver dispatch, evidence entry from the calendar and list, handling of out-of-hours visits and partial CSV failures, plus selected translated controls. Apply [driver deployment](DRIVER-DEPLOYMENT.md) before using dispatch.
- Local checks cover synthetic PostgreSQL cases and browser fixtures. Production deployment, actual browser push, provider ingestion, agent health, authenticated multi-role sessions and translation review still need independent evidence.

## Deployed infrastructure confirmed by project owner

- Supabase SQL migrations applied through `supabase/migrations/202612250001_operations.sql` (user-confirmed).
- Vercel Web Push environment variables configured: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (user-confirmed).

## Status by category

### 1. Implemented and tested locally

- Core Next.js 15 App Router platform (public catalogue, 9-role dashboards, auth/MFA, consultations, partner marketplace, readiness workspaces, AI workspace, voice search).
- End-to-end DB workflows tested via `node scripts/test-partner-schedule.mjs` in local PostgreSQL across all 6 partner categories, journeys, service desk, task inbox, blackouts, bed allocation/release, vehicle approval, pickup OTP, rehab programmes/assessments, guides, settlement reconciliation, and account closure.
- Quotation OCR (`QuoteReader`) with offline Tesseract + PDF.js extraction and new structured `parseQuoteAmount` / `quoteSummary` (currency, amount, deposit, stay, inclusions, exclusions, validity).
- Care operations (`/workspace/care-services`) enhanced with role-specific summary cards, vehicle expiry status badges (`expired`, `expiring_soon` <= 30d, `valid`), completed trip history for transport partners, self-reported rehab summary metrics (count, average pain/mobility, latest score, overdue flag), and printable settlement reconciliation statement tables.
- Browser notification preferences (`PushPreferences`) inspecting live device permission and Service Worker subscription status.
- Public condition guides on `/treatments` and `/treatments/[slug]` with validated HTTPS source links, >180-day review freshness flags, specialist/hospital discovery links, and graceful fallback.
- Patient DPDP data export (`/api/patient/export-data`) expanded to include `journey_events`, `care_entries` (excluding ephemeral GPS points), `mb_requests`, `mb_work` (rehab programmes/assessments), and `booking_feedback`.
- Partner transport task status API (`/api/partner/task-status`) hardened to return proper HTTP `400`/`403` codes instead of `500` on permission, transition, and trigger rejections.
- AI assistant (`src/lib/ai-engine.ts`, `src/lib/assistant-navigation.ts`) extended with natural operation-form synonyms, role-scoped read-only care operations summaries, and safe aliases (`operations`, `inbox`, `desk`, `journey`) without relaxing `/workspace/operations` restrictions.
- 15 non-English locale packs (`public/locales/*.json`) updated with all new Care operations, Push status, OCR, and condition guide labels.
- Handover documentation set completed under `docs/`.

### 2. Implemented, awaiting live verification

- End-to-end browser Web Push delivery receipt (requires enabling push on a real private device and observing the next authenticated `/api/consultations/reminders` cron tick).
- Production Next.js build (`npm run build`) and deployed Vercel preview/production smoke check.
- Multi-account staging browser verification (`node scripts/check-roles-browser.mjs` against a disposable HTTPS staging project with 10 role storage states).
- Live 7-agent verification walkthrough (`docs/VERIFY-SEVEN-AGENTS-LIVE.md`) and Overpass API availability (`osm_providers` previously saw upstream HTTP 502/timeouts).
- Real Supabase Auth soft-deletion retry path on a disposable staging account.

### 3. Partially implemented / ongoing

- See [Remaining work](REMAINING-WORK.md) for items requiring curated clinical/provider data, external credentials, or dedicated schema expansion.

### 4. Preserved untracked workspace items

Left untouched in working tree during takeover:
- `.github/workflows/residual-research.yml`
- `AGENTS.md`
- `docs/PROJECT-ARCHITECTURE.md`
- `output/`
- `public-ratings-review.json`
- `public/landing-preview/`

## Capacity and calendar update

Capacity and calendar additions are local. Database migration and hosted role checks remain operator tasks. See deployment guide.

## Care records update

Baseline 524335a. The care records update requires the migration in the deployment guide. Local disposable fixtures are separate from hosted verification.

## Family access and operations extensions

Compared with f2d0132. Local tests cover a disposable database and synthetic browser accounts. The extension migration and hosted role walkthrough require operator verification.

## Interface languages and feedback

The additional translation packs are incremental and machine-generated. Run the coverage check in the deployment guide before claiming full language coverage.

## Care planning and operations update

Increment from 1e83525. The patient journey preview, inbox board, city map, agent summaries and guided assistant queue are local changes. The demonstration uses synthetic state. Production verification remains outstanding.

## Coordination release

Changes after b38ba10 require the coordination migration. Synthetic database checks and browser fixtures do not establish hosted migration or signed-in staging success. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

Local application and database changes require migration, deployment and separate authenticated staging checks.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

Baseline 3d56190. Changes require the workspace migration, application deployments and isolated role checks.

## Workspace follow-up

Local follow-up against 76081f1. No hosted migration or staging verification is implied. See [deployment and role checks](FOLLOWTHROUGH.md).
