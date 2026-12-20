# MedBridge changelog

## Unreleased (takeover hardening & documentation)

### Added
- `src/lib/operations-metrics.ts` with pure helpers for rehabilitation summaries (`summarizeRehabProgramme`), vehicle expiry checks (`vehicleExpiryStatus`), structured settlement statement parsing (`parseSettlementNote`), HTTPS guide source extraction (`extractGuideSources`), and review freshness flags (`guideFreshnessLabel`).
- Handover documentation set: `docs/FEATURE-INVENTORY.md`, `docs/ROLE-PERMISSIONS.md`, `docs/IMPLEMENTATION-STATUS.md`, `docs/REMAINING-WORK.md`, `docs/DEPLOYMENT-GUIDE.md`, `docs/AI-CAPABILITIES.md`, and `docs/CHANGELOG.md`.
- 27 new UI labels across all 15 non-English locale packs in `public/locales/*.json`.
- Unit tests in `scripts/operations.test.ts` covering `parseQuoteAmount`, `quoteSummary`, rehab stats, vehicle expiry, settlement parsing, guide source/freshness helpers, safe assistant aliases, and new locale keys.

### Changed
- `src/app/api/patient/export-data/route.ts`: included `journey_events`, `care_entries` (excluding ephemeral `position`), `mb_requests`, `mb_work` (programmes/assessments), and `booking_feedback` in the authenticated patient DPDP export.
- `src/app/api/partner/task-status/route.ts`: returned proper HTTP `403`/`400` status codes (instead of `500`) on unauthorized tasks, invalid transitions, and database `P0001` trigger errors.
- `src/lib/quote-extract.ts` and `src/components/quote-reader.tsx`: added structured currency/amount parsing (`parseQuoteAmount`) and `deposit`/`stay` preview in `quoteSummary` (preserving `quoteFields` contract).
- `src/components/push-preferences.tsx`: added live browser permission and Service Worker subscription status detection with MedBridge-styled status badge.
- `src/app/workspace/care-services/page.tsx`: added role-specific summary cards, completed trip history for transport partners, vehicle expiry warning badges, self-reported rehab summary metrics and overdue indicators, and printable settlement reconciliation statement tables.
- `src/app/treatments/page.tsx` and `src/app/treatments/[slug]/page.tsx`: linked approved condition guides with validated HTTPS source links, >180-day freshness badges, hospital/specialist search links, and graceful error fallback.
- `src/lib/ai-engine.ts` and `src/lib/assistant-navigation.ts`: added operation-form synonyms, role-scoped read-only care operations summaries (excluding doctor self-authored guides), and safe navigation aliases without relaxing `/workspace/operations`.

## `ccece1a` — Care operations, bed allocation, vehicles, pickup OTP, rehab, OCR, Web Push, settlements
- Implemented `/workspace/care-services`, `/api/operations`, `202612250001_operations.sql`, offline quotation OCR, Web Push delivery, settlement reconciliation, account closure removal/retry, and bulk city discovery. (Migration and VAPID environment variables confirmed applied by owner.)

## `8ac10fb` — Follow-through, task inbox, inventory blackouts, operating reports
- Added `202612240001_follow_through.sql` and `202612240002_inventory_reports.sql`, `/workspace/inbox`, `/api/tasks`, resource blackout management, intelligent quote comparison, and reporting views.

## `b5e6c8a` — Service desk, rehabilitation, claims, live tracking, verified ratings
- Added `202612230001_service_desk.sql`, `/workspace/desk`, `/api/desk`, and expanded provider discovery.

## `0c77dc1` — Care journey, admissions, expenses, verified reviews
- Added `202612220001_journey.sql`, `/workspace/journey`, `/api/journey`, and booking feedback summary view.

## `d0bdaa0` — Six partner workflows and resource scheduling
- Added `202612210001_partner_schedule.sql` covering `Transport`, `Accommodation`, `Interpretation`, `Rehabilitation`, `Travel agent`, and `Hospital` partner workflows.
