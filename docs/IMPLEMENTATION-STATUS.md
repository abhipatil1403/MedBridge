# MedBridge implementation status

Baseline commit: `ccece1a` (`main...origin/main`) plus uncommitted takeover hardening edits in the working tree.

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
