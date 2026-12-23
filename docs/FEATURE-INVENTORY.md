# MedBridge feature inventory

## Driver shifts and receipts

Transport owners offer shifts, assign accepted drivers and record external payments in Care operations. Drivers use /driver for shifts, transfers, receipt confirmation and disputes. Browser notification status and retry appear in Care operations.

## Changes after ccece1a

| Screen | What to verify |
|---|---|
| Public conditions and treatments | Search and filter /conditions, open /conditions/[slug] and follow links to published providers. Coverage depends on curated mappings. |
| Patient journey | /workspace/journey combines next steps, documents, upcoming visits, obligations and case communication. |
| Care operations | /workspace/care-services shows role-specific ward census, procedure dates, rehabilitation templates, threshold alerts, score trends, transfers and pickup codes. |
| Finance | /workspace/finance supports local scenarios, instalment estimates and refund modelling. Quote drafts require human verification. |
| Partner | /partner/services shows inventory, scorecard and a CSV preview for up to 25 rows. Submitted listings require approval. |
| Doctor | Consultation calendar and list support scheduling, evidence-based attendance entry and completion. Recorded fees are separate from payouts. |
| Admin | Overview contains data and security checks. /admin/integrations reports configuration presence and links to existing workflows. A configured adapter still needs a provider test. |
| Driver | /driver lists delegated open transfers and vehicle, code and trip actions. See [deployment](DRIVER-DEPLOYMENT.md). |

Source-verified inventory against repository root (`main` after `ccece1a`). See [Implementation status](IMPLEMENTATION-STATUS.md) for verification tiers and [Role permissions](ROLE-PERMISSIONS.md) for access boundaries.

## Public website (`src/app/`)

| Module | Route(s) | Key files |
|---|---|---|
| Landing & discovery | `/`, `/search` | `src/app/page.tsx`, `src/app/search/page.tsx`, `src/lib/hero-search.ts` |
| Treatments & guides | `/treatments`, `/treatments/[slug]` | `src/app/treatments/page.tsx`, `src/app/treatments/[slug]/page.tsx`, `src/lib/treatment-benchmarks.ts`, `src/lib/operations-metrics.ts` |
| Hospitals & cities | `/hospitals`, `/hospitals/[slug]`, `/city/[slug]`, `/provider-data` | `src/lib/public-catalogue.ts`, `src/lib/catalogue-integrity.ts`, `src/app/provider-data/page.tsx` |
| Specialists | `/doctors`, `/doctors/[slug]` | `src/app/doctors/page.tsx`, `src/app/doctors/[slug]/page.tsx` |
| Cost & comparison | `/cost-comparison`, `/compare` | `src/lib/cost-benchmarks.ts`, `src/lib/compare-store.ts`, `src/app/api/fx-rates/route.ts` |
| Travel & visa | `/medical-visa`, `/book-flights`, `/travel-concierge` | `src/lib/travel-hubs.ts`, `src/lib/assistant-destinations.ts` |
| Clinical consultations | `/second-opinion`, `/video-consult`, `/consultations`, `/consultations/[id]` | `src/lib/consultations.ts`, `src/lib/livekit.ts`, `src/lib/razorpay.ts` |
| Recovery & rehab | `/recovery-packages`, `/recovery-packages/[slug]`, `/neuro-rehab`, `/care-packages` | `src/lib/recovery-policy.ts` |
| Stories, insights & trust | `/patient-stories`, `/insights`, `/about-us`, `/partner-with-us`, `/ccp`, `/privacy-policy`, `/terms-of-service`, `/medical-disclaimer` | `src/app/patient-stories/page.tsx`, `src/app/api/partner-applications/route.ts` |
| Global controls | All routes | `src/lib/languages.ts` (16 locales under `public/locales/`), currency switcher, voice search (`/api/search/voice`) |

## Role workspaces

| Workspace | Route(s) | Core capabilities |
|---|---|---|
| Patient cases & vault | `/patient/cases`, `/patient/cases/[id]`, `/profile/reports` | Case creation, medical report upload (`case-vault`), quote acceptance, messages, recovery check-ins, DPDP export (`/api/patient/export-data`), deletion review |
| Care journey | `/workspace/journey` | Verified quote comparison & CSV export, admission/treatment/discharge/follow-up timeline (`mb_journey_event`), private expense journal, local browser quotation OCR (`QuoteReader`) |
| Service desk | `/workspace/desk` | Visa & insurance claim trackers, completed visit notes/medication/exercises, exercise self-reports, visit ratings, partner branches/delegates/shifts, resource blackouts (`mb_blackouts`), external settlement recording |
| Task inbox | `/workspace/inbox` | Assignment-derived human handoffs (`mb_routes`, `mb_requests`, `mb_inbox`), due reminders (`mb_remind_tasks`), public review moderation & withdrawal, account closure requests |
| Care operations | `/workspace/care-services` | Role-specific summary strip, hospital bed allocation/release (`mb_work`), transport vehicle registration/expiry badges/approval, 6-digit pickup OTP (`mb_pickup`), completed trip history, doctor peer-reviewed guides, rehabilitation programmes & daily pain/mobility summaries, printable settlement reconciliation statements, browser Web Push (`PushPreferences`), admin sign-in removal & Auth retry |
| Shared readiness workspaces | `/workspace/{care,support,finance,intake,caregivers,sharing,privacy,availability,credentials,operations,team,services}` | `src/components/readiness-workspace.tsx`, `src/app/api/workspace/route.ts`, `src/lib/readiness.ts` |
| Hospital & Doctor | `/provider`, `/provider/tools/*` | Quote requests, consultations, specialists, visa letters, hospital details, treatment directory |
| Partner marketplace | `/partner`, `/partner/services`, `/partner/tools/*` | Business onboarding, service listings, bookings, resource scheduling across 6 categories (`Transport`, `Accommodation`, `Interpretation`, `Rehabilitation`, `Travel agent`, `Hospital`), shifts, live pickup position sharing |
| Coordinator / Operations | `/ops/cases`, `/ops/copilot`, `/ops/transport`, `/workspace/operations` | Case triage, stage updates, call intake, transport assignment, restricted exceptions & performance |
| Compliance | `/compliance`, `/compliance/tools/*` | Account privacy requests, profile reviews, outcome claims, duplicate profile review |
| Administration | `/admin`, `/admin/agents`, `/admin/partners`, `/admin/accounts`, `/admin/providers`, `/admin/catalogue/*`, `/admin/operations`, `/admin/reviews`, `/admin/intake`, `/admin/transport` | Platform overview, partner & listing approvals, catalogue CRUD, operating reports (`mb_city_report`, `mb_settlement_report`, `mb_agent_report`), link to separate `agent-ops` dashboard |

## Autonomous agents (`agent-ops/`)

Seven agents: `research`, `content`, `outreach`, `finance`, `care_enquiries`, `partner_success`, `quality`. Deployed as a separate Vercel project (`agent-ops/api/index.mjs`, `agent-ops/api/tick.mjs`) with Supabase checkpoints, source quotas (`osm_providers`, `official_providers`, World Bank, ClinicalTrials, EBI), candidate staging, human approval workflows, and free-runtime mode.

## Preserved research assets

Review-renewal and residual-planning research scripts, baselines, and benchmark results live in `agent-ops/research/`, `agent-ops/src/residual-*.mjs`, `agent-ops/src/review-renewal.mjs`, and `.github/workflows/residual-research.yml`. Keep these intact.

## Capacity and calendar update

Hospitals directory switches between cards, compact list and filtered city counts. Ctrl+K or the search icon opens translated workspace destinations. Care services shows hospital capacity, transfer and recovery schedules where applicable. Journey shows dated arrangements, procedure times and spending by currency. Driver ledger shows shifts. Calendar dates use India time.

## Care records update

Journey → accepted offer → payment schedule and statement. Journey → discharge record → print. Care operations → programme → session attendance. Care operations → push preferences and recent attempts. Admin Care operations shows missing or old guide reviews. Condition pages list matching catalogue procedures.

## Family access and operations extensions

Family access → Recovery permission shows current scope, change history since migration and print. The authorised caregiver chooses an active case-linked programme and records one daily assessment shared with the patient and clinician. Care operations → Specialist statement supports month filtering, printed statements, external transfer reporting by administrators and receipt confirmation or dispute by the assigned specialist. Provider reviews flags fee checks after 90 days, missing reviews and accreditation expiry. Confirmed hospital closure sets is_active to false. Review these evidence dates manually.

## Interface languages and feedback

The site and operations console use local static translations. Missing phrases retain their English text. Transient messages use tinted toasts. Retry controls and progress remain visible.

## Care planning and operations update

Journey → priorities, timeline links, document count, date review, quote coverage, recovery and printable care passport. Inbox → Board. Hospitals → Map. Capacity → ward occupancy grouped by slash-prefixed labels. Admin → queue workload. AI → enter multiple lines and review one request at a time.

## Coordination release

The new controls appear in Hospital capacity, Care journey, partner Services, AI conversations, Hospitals → Map and Admin overview. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

The care tools rollout maps twenty additions and extensions to their screens and limitations.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

The release checklist records the scope and limits of all 48 requested items.

## Workspace follow-up

Added account session blocking, plan retrieval, queue estimates, service disputes, partner alternatives, ward layout editing and commission corrections. See [deployment and role checks](FOLLOWTHROUGH.md).
