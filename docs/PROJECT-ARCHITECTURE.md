# MedBridge architecture

## Driver shifts and receipts

mb_dispatch wraps the restricted mb_dispatch_base function. The shift and fee ledger shares the logistics transaction. Verified completion moves a fee to due before the existing pickup cleanup. The history records external references and receipt or dispute actions. The server never initiates bank transfers.

## Transfer delegation

The partner page and /driver read the service-only mb_dispatch list. DispatchControls submits same-origin commands to /api/driver. The server derives identity from the session and generates pickup codes. PostgreSQL serializes writes on logistics_tasks, validates delegation and reuses mb_work_write for pickup and verification. mb_driver_events stores actor, task, action and time. No GPS or medical notes are collected by this flow.

[Handover](../AGENTS.md) · [Status](IMPLEMENTATION-STATUS.md) · [Role matrix](ROLE-PERMISSIONS.md)

## Runtime map

```text
Browser → Next.js App Router (repository root, Vercel)
          ├─ server pages and client forms → authenticated route handlers
          ├─ /api/ai/orchestrate → assistant tools → confirmed portal actions
          └─ Supabase Auth, PostgreSQL, Storage and Realtime

Admin → /admin/agents → separate agent-ops application (second Vercel project)
Supabase Cron → protected agent tick → bounded jobs → evidence, findings, drafts
Supabase Cron → portal reminder endpoint → push, room cleanup, refund and mail processing
```

The two deployments have independent configuration. The diagram describes the intended wiring. Check actual deployments, scheduler health and environment scopes separately. The seven background agents and conversational assistant have different entry points and permissions.

## Change map

| Concern | Read first | Follow through |
|---|---|---|
| Portal layout | `src/app/layout.tsx`, `globals.css`, `src/components/portal-shell.tsx` | Navigation labels, icon mappings, translations and responsive behaviour |
| Identity | `src/middleware.ts`, `src/lib/workflow.ts`, `src/lib/auth-navigation.ts` | Session, active profile, MFA requirements and record scope |
| Data clients | `src/lib/supabase/{client,server,admin}.ts` | Privileged reads need explicit filters. Inspect grants on the underlying RPC |
| Public catalogue | `src/lib/public-catalogue.ts`, `catalogue-integrity.ts`, `care-matching.ts` | Publication state, provenance, exclusions and profile detail routes |
| Partner lifecycle | `src/app/api/partner*`, `src/app/partner`, partner scheduling migration | Application → approval → service listing → order → session → completion/dispute |
| Case journey | `src/app/workspace/journey/page.tsx`, `src/components/journey-form.tsx`, `journey-tools.tsx` | Case ownership → accepted verified quote → admission → discharge → review |
| Clinical and operational records | `src/app/workspace/desk`, `inbox`, `care-services` | See the database map below |
| Assistant | `src/app/api/ai/orchestrate/route.ts`, `src/lib/ai-engine.ts` | Authorised tools, filtered cards and confirmation forms |
| Background service | `agent-ops/api/index.mjs`, `tick.mjs`, `agent-ops/src/http-handler.mjs` | Policy, sources, worker, checkpoints, approval and output records |
| Notifications | `src/app/api/consultations/reminders/route.ts`, `src/lib/push-delivery.ts` | Subscription → queue trigger → scheduled send → browser service worker |

## Database map

Files below are under `supabase/migrations/`. Earlier migrations define required base tables, functions and permissions. These entries are a change map, not a fresh-database bootstrap script.

| Migration suffix | Main contract |
|---|---|
| `202612100001_dependency_aware_review_renewal.sql` | Review dependencies and renewal on changes |
| `202612110001_agent_free_runtime.sql` | Bounded background execution |
| `202612190001_provider_pipeline.sql` | Candidate records, provenance and run outputs |
| `202612200001_assistant_actions.sql` | Persisted assistant actions |
| `202612210001_partner_schedule.sql` | Resources, service sessions, overlap and completion guards |
| `202612220001_journey.sql` | `/api/journey` → `mb_journey_event` → journey events, costs, booking feedback and summary views |
| `202612230001_service_desk.sql` | `/api/desk` → `mb_care_write` → care entries and consultation rating view |
| `202612240001_follow_through.sql` | `/api/tasks` → `mb_request` → assignment-derived routes, inbox, request log and reminders |
| `202612240002_inventory_reports.sql` | Inventory mode → `mb_pause_resource` → blackout checks and reporting views |
| `202612250001_operations.sql` | `/api/operations` → `mb_work_write`, subscription handling and Auth removal. Tables include `mb_work`, `mb_pickup`, `mb_push`, `mb_privacy` |

Database transactions end at the database boundary. External email, Auth, Web Push and financial providers can fail independently. Preserve pending states and retry paths. Account removal, for example, disables the profile first and may need an Auth retry.

See [Care services](CARE-SERVICES.md), [Follow-through](FOLLOW-THROUGH.md), [Partner workflows](REGIONAL-CARE-AND-PARTNERS.md) and [Agent hosting](../agent-ops/FREE-HOSTING.md) for operational detail.

## Capacity and calendar update

The operations handler sends the session actor to mb_capacity. Bed inventory locks guard existing allocation writes. Hospital advisory locks serialize theatre conflict checks. Journey event triggers cancel future slots on discharge or withdrawal. CareCalendar projects dated records in IST without a separate calendar store.

## Care records update

The operations route authenticates the actor and calls mb_record for financial and attendance reads and writes. PostgreSQL serializes writes on the source, stores cents, rejects duplicate references and queues patient updates. Push choices filter new events before device coalescing. Attempt history records outcome and timestamp only, with a rolling limit of 50 per account.

## Family access and operations extensions

The session-derived /api/operations actor calls mb_extension through the service role. The database rechecks the active account, case, programme and grant or paid consultation under locks. The patient owns the assessment and assisted_by stores the submitting caregiver. The grant trigger resets write access on scope, expiry and revocation changes. Statement status is separate from payment processing. Consent event history starts at installation.

## Interface languages and feedback

The language provider combines the main locale with a supplementary static dictionary. Agent operations serves a standalone subset from its assets directory. Push notifications use generic copy in the language cookie or browser language.

## Care planning and operations update

CarePreview consumes the patient-only data assembled by the existing journey handler. No new database permissions. The inbox groups only the current viewer page. Optional refresh calls the current route every two minutes when visible. Map view embeds an OpenStreetMap city map. The external map receives the browser request only when the view is selected.

## Coordination release

The coordination API authenticates the current actor and checks request origin and rate limits. Its database function handles calendar and sharing operations. Only the server can access coordination tables. AI plan updates compare revisions and verify session ownership. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

The coordination endpoint dispatches authenticated operations to mb_care_tools. The protected consultation reminder invokes mb_offer_openings. Simulation and OCR run on device.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

The coordination route calls mb_workspace with the session identity. Browser-only display settings contain no case records. The existing notification worker is reused without offline caching of authenticated responses.

## Workspace follow-up

Shared actor checks use the authenticated session ID with mb_device_access. The coordination endpoint routes follow-up operations to mb_followthrough. Both functions require service access. See [deployment and role checks](FOLLOWTHROUGH.md).
