# MedBridge changelog

## Driver shifts and receipts

Added shift scheduling and external payment reconciliation, local translation coverage checks, browser subscription recovery and a read-only rollout report.

## Local follow-up to 0ac94c1

- Added dedicated driver assignments with revocation, pickup verification and a restricted dashboard. Database deployment required.
- Updated filters, calendar navigation, attendance evidence, partner import recovery and integration details. Added selected translated labels and a local browser regression check.

## Unreleased (wave 5: admin external integrations & paid/regulatory readiness hub)

### Added
- `src/lib/integration-registry.ts`: server-side boolean-only environment readiness registry covering all active free/optional adapters, paid commercial services, and external institutional/regulatory dependencies (never exposing secret values or simulating fake transactions).
- `src/app/admin/integrations/page.tsx`: admin-only printable readiness console with live counters, filter pills (`All`, `Configured`, `Not configured`, `Paid services`, `External access`), clickable live free fallbacks, exact env var labels, adapter endpoints, and commercial/regulatory boundary notes.
- `scripts/integrations.test.ts` verifying zero secret leakage, accurate status categorization, internal fallback links, and strict admin-only access.

### Changed
- Linked `/admin/integrations` from `src/lib/portal-destinations.ts`, `src/components/workspace-nav-icons.tsx`, and `src/components/admin-pulse.tsx`.

## `999d101` — Doctor calendar, mark-completed & attendance flow, earnings ledger, procedure calendar, OCR draft copy & partner CSV import

### Added
- `src/lib/calendar-grid.ts` and `src/components/consultation-calendar.tsx`: timezone-aware Month / Week / Day Google/Teams-style interactive calendar with Today/Prev/Next controls, color-coded status pills, Unscheduled requests rail, and appointment details modal with direct actions (Join video room, Mark as completed, Schedule/Reschedule, Download `.ics`, Cancel).
- `src/components/partner-csv-import.tsx`: preview-and-validate bulk CSV listing importer (up to 25 rows) aligned to `listingInput` validation (`price_unit`, `SERVICE_CURRENCIES`, 20+ char description, duplicate checks) submitting via `POST /api/partners` for admin approval.
- `scripts/calendar.test.ts` covering timezone conversion, Monday-start week/month grids, and day grouping.

### Changed
- `src/components/consultation-desk.tsx`: added Calendar/List toggle (defaulting to Calendar for doctors), consultation fee ledger summary (recorded USD fees for completed vs upcoming paid visits), prominent **Mark as completed** button with summary template dialog, inline explanation when unpaid video consultations cannot yet be completed, **Mark attended** / **No-show** actions backed by `mb_attendance` (returning boolean success so notices never appear on error), and `attendance_status` badge.
- `src/app/workspace/care-services/page.tsx`: added upcoming hospital procedure & follow-up calendar derived from scheduled `journey_events`.
- `src/components/quote-reader.tsx`: added **Copy structured draft** action.
- `src/app/partner/services/page.tsx`: added `PartnerCsvImport` for approved partners.

## `wave 3` — Rehab templates & alerts, financial planner, ward census, partner scorecard, comms timeline & security audit

### Added
- `src/lib/rehab-library.ts`: 5 curated clinician starter rehabilitation templates plus `formatRehabThreshold`, `parseRehabThreshold`, and `evaluateRehabAlert`.
- `src/lib/financial-planning.ts` and `src/components/financial-planner.tsx`: scenario budget calculator (min/expected/max + contingency), deposit & instalment schedule builder (penny-exact rounding), partial refund estimator, CSV export, and printable summary on `/workspace/finance`.
- `src/lib/partner-scorecard.ts` and `src/components/partner-export-button.tsx`: partner completion/cancellation rates, listing/enquiry metrics, and CSV export on `/partner/services`.
- `src/components/security-audit-panel.tsx`: admin-only account status, caregiver grants, document access events, pending Auth retries, and retention rule table inside `/admin`.
- `scripts/wave3.test.ts` covering rehab templates/alerts, scenario budgets, instalment rounding, partial refunds, and partner scorecards.

### Changed
- `src/components/operation-form.tsx` and `src/app/api/operations/route.ts`: doctors can choose starter templates and escalation thresholds when assigning rehab programmes; patient assessments crossing thresholds notify the assigning doctor without leaking raw scores in push notifications.
- `src/app/workspace/care-services/page.tsx`: added hospital active/released ward census board and threshold alert badges on rehabilitation programmes.
- `src/app/workspace/journey/page.tsx`: added unified case communication timeline combining `case_messages`, `escalations`, and `mb_requests`.
- `src/app/workspace/[section]/page.tsx`: rendered `FinancialPlanner` on `/workspace/finance`.
- `src/app/partner/services/page.tsx`: added performance & inventory summary with CSV export.
- `src/components/admin-pulse.tsx`: included `SecurityAuditPanel`.

## `c171245` — Unified journey intelligence, condition directory, matching explanations, data intelligence centre & rehab chart

### Added
- `src/lib/journey-intelligence.ts`: deterministic journey progress & next action, specialty-aware document checklist, unified upcoming calendar across consultations/transfers/bookings/check-ins/task deadlines with overdue detection, and multi-currency open obligation aggregation.
- `src/lib/condition-directory.ts`, `src/app/conditions/page.tsx`, and `src/app/conditions/[slug]/page.tsx`: public non-diagnostic condition-to-specialty/treatment care pathways dynamically querying live published hospitals, specialists, and peer-reviewed doctor guides.
- `src/lib/data-intelligence.ts`: pure provider quality auditing, stale timestamp checks, and normalized duplicate-hospital grouping for the Admin Data Intelligence Centre.
- `src/components/rehab-chart.tsx`: accessible zero-dependency inline SVG trend chart for self-reported pain & mobility scores with formula-injection-safe CSV export.
- `scripts/intelligence.test.ts` covering all new helpers, navigation permissions, and locale keys.

### Changed
- `src/app/workspace/journey/page.tsx`: rendered journey progress strip, next recommended action, open obligations summary, document readiness checklist, and unified upcoming calendar.
- `src/lib/journey-planning.ts` and `src/components/journey-tools.tsx`: added evidence completeness score (0–100%), >180-day hospital record freshness checks, optional required-inclusion pill filters, and detailed matched/missing explanations.
- `src/components/operating-reports.tsx`: upgraded with the Admin Provider Data Intelligence Centre (active counts, missing-data progress bars, duplicate hospital groups, candidate funnel, and failed source alerts).
- `src/app/workspace/care-services/page.tsx`: integrated `RehabChart` inside each rehabilitation programme card with assessments.
- `src/app/treatments/page.tsx`: added link to `/conditions`.
- `src/lib/ai-engine.ts` and `src/lib/assistant-navigation.ts`: added condition pathway lookup and safe `/conditions` navigation aliases.
- Updated all 15 non-English locale packs in `public/locales/*.json`.

## `798c614` — Takeover hardening & documentation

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

## Capacity and calendar update

Added hospital bed status, theatre reservations and maintenance, patient itinerary, recovery, transfer and driver calendars, hospital list and city views, spending bars and workspace search. Earlier consultations no longer complete recovery.

## Care records update

Added accepted quote statements, external instalments and partial refunds, doctor attendance records, discharge printing, guide age alerts, editable quotation drafts, catalogue matches and device alert history. The research parser supports nested rosters. Review older candidates for duplicates when upstream @id values replace name-only identifiers.

## Family access and operations extensions

Added explicit family recovery permission and grant history, external specialist settlement statements, provider review tracking, on-demand assistant selectors, translated action aliases and a disposable restore drill.

## Interface languages and feedback

Added supplementary UI dictionaries, agent operations language assets, localized push text and tinted success and error toasts.

## Care planning and operations update

Added a patient planning preview, ward totals, inbox columns, hospital city map, queue summaries, device check, stepwise assistant requests, bounded provider fallback and synthetic demo and evaluation scripts.

## Coordination release

Added transactional procedure moves, approval of related partner time changes, expiring QR access, persistent assistant steps, mapped branches and admin financial summaries. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

Added patient estimates and opening alerts, meeting points, scheduling, report excerpts, commission snapshots and agent scorecards.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

Extended travel, family progress, discharge, provider templates, booking change requests, calendar views, admin reporting, agent views and browser settings.

## Workspace follow-up

Added session controls, bed layouts, service receipts, case replay, schedule estimates, booking conflict previews and administrative reporting. See [deployment and role checks](FOLLOWTHROUGH.md).
