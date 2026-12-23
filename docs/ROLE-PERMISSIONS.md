# MedBridge role permissions

## Driver shifts and receipts

Only the active Transport owner can offer shifts and set transfer fees. The assigned driver alone accepts a shift and confirms or disputes a reported payment. Either party can cancel an unoccupied current shift. Records remain scoped to the parties. No assistant or public client has direct write access to the ledger.

## Driver

An administrator provisions a dedicated active driver profile. A transport owner assigns an existing transfer and approved vehicle by driver email in Care operations. Drivers have /driver only among protected pages. They cannot access the partner dashboard, AI workspace, patient records or unrelated transfers through dispatch. The driver RPC rechecks the current owner, business, vehicle, assignment and active roles. The existing owner remains responsible for the logistics task. See [driver setup](DRIVER-DEPLOYMENT.md).

Authoritative reference derived from `src/lib/auth-navigation.ts`, `src/lib/portal-destinations.ts`, `src/lib/assistant-navigation.ts`, `src/lib/workflow.ts`, and PostgreSQL RPCs through `202612250001_operations.sql`.

## Roles

All nine database roles recognized by `ROLE_HOMES`:

- `patient` — home `/patient/cases`
- `family_co_decider` — home `/patient/cases` (restricted; no private reports, appointments, visa, `/workspace/care-services`, `/workspace/inbox`, `/workspace/desk`, `/workspace/journey`, `/workspace/services`, `/workspace/intake`, `/workspace/caregivers`, `/workspace/sharing`, `/workspace/privacy`)
- `provider_owner` — home `/provider` (scoped to `affiliated_hospital_id`)
- `doctor` — home `/provider` (scoped to `affiliated_doctor_id`)
- `coordinator` — home `/ops/cases` (scoped to assigned cases on journey/inbox)
- `case_manager` — home `/ops/cases` (scoped to assigned cases)
- `local_partner` — home `/partner` (scoped to owned `partner_businesses`, assigned `logistics_tasks`, delegated branch shifts)
- `compliance_reviewer` — home `/compliance` (no `/workspace/inbox` menu item; separate privacy vault deletion lease workflow)
- `admin` — home `/admin` (platform administration, vehicle/partner/listing approvals, reconciliation, confirmed closure execution)

## Key boundary rules

| Surface / RPC | Allowed actors | Server-side enforcement |
|---|---|---|
| `/api/operations` → `mb_work_write` | Active authenticated users | `sameOrigin`, `limitRequest("operations:" + id, 30, 60)`, role + ownership + state transitions inside SQL; `authenticated`/`anon` revoked on `mb_work`, `mb_pickup`, `mb_push`, `mb_privacy` |
| `guide` submit / peer review | `doctor` with `affiliated_doctor_id` | Author cannot approve own guide; reviewer must be a different active doctor with a different `affiliated_doctor_id` |
| `bed` allocate / release | `provider_owner` | Case must have accepted verified quote for `affiliated_hospital_id` and active admission event (`scheduled`/`admitted`/`treatment`); unique active ward/bed label per hospital and one active bed per case; auto-released on `discharge`/`withdrawn` trigger |
| `vehicle` register / approve | `local_partner` (approved Transport business) / `admin` | Future expiry required; unique active/pending registration; admin cannot self-approve own submission |
| `pickup` / `verify` OTP | Assigned `local_partner` (`en_route`) | Requires approved unexpired vehicle; 6-digit code expires in 10 min; max 5 tries; `mb_trip_guard` trigger blocks completion until verified when vehicle/code exists |
| `programme` / `assessment` | `doctor` / assigned `patient` | Programme requires completed consultation owned by doctor; assessment requires active programme assigned to patient, `0–10 / 0–10` format, unique per UTC day |
| `invoice` reconciliation | `admin` | Must match exact `Settlement reference` and `Net` amount on existing `care_entries` settlement for a completed partner order |
| `closure` / `retry` sign-in removal | `admin` | Requires open patient `account closure` request beginning with `[Delete sign-in confirmed] `, explicit `confirm === "yes"`, cannot target self; disables profile, deletes `mb_push`, withdraws public reviews, calls `auth.admin.deleteUser(subject, true)` |
| `/api/tasks` → `mb_request` | Assigned sender/receiver per `mb_routes` | Active profile check, assignment re-verified on every read/answer/reminder, consent required for `public review`, admin moderates reviews |
| `/api/desk` → `mb_care_write` | Role-scoped per category | Advisory transaction lock on `source_id`; revoking branch delegate immediately blocks shift writes |
| `/api/journey` → `mb_journey_event` | `patient` owner / `provider_owner` with accepted verified quote | Strict transition graph with optimistic `previous` event check; private expenses keep `hospital_id = null` |
| `/api/partner/task-status` | Assigned `local_partner` or `admin` | `sameOrigin`, `limitRequest`, transition validation (`400`/`403` on rejection, not `500`), trigger enforcement |
| `/api/patient/export-data` | `patient` only | Always binds every query to `actor.id` or patient's own case/order IDs; excludes ephemeral GPS `position` rows |
| `/workspace/operations` | `admin`, `coordinator` (and `case_manager`) | Preserved separate from `/workspace/care-services`; negative tests in `scripts/assistant-navigation.test.ts` enforce rejection for `patient` |
| `/api/ai/orchestrate` | Active authenticated profile | Session & case ownership checked; `visibleCards(actor.role, cards)` filters returned action/navigation cards on server |

## Service-role rule

`src/lib/supabase/admin.ts` is server-only. Every privileged query must apply explicit actor/role/ownership/affiliation filters in code. Never pass service-role keys to client bundles.

## MFA rule

`getActor()` (`src/lib/workflow.ts`) checks `needsMfa(role, aal)` and verified auth factors; accounts requiring MFA receive HTTP `403` until `aal2` is completed at `/profile/security`.

## Capacity and calendar update

Active provider owners manage only their affiliated hospital capacity. Booking requires a verified accepted quote and eligible admission. Patients see only upcoming start/end and slot ID for their own case. All writes require the authenticated operations endpoint. Workspace search uses existing role navigation.

## Care records update

The verified accepted quote hospital owner records billing entries. The original programme doctor with a current matching consultation affiliation records attendance. The patient reads only their own entries. Push choices and attempts are scoped to the signed-in user. No additional AI authority.

## Family access and operations extensions

Patient grant owners alone can enable or disable family recovery writes. View-only progress and report permissions never independently authorise submission. A caregiver must have an active patient account and an unexpired, unrevoked opt-in for the exact case. The original programme clinician and patient receive a generic alert. Doctors read their completed paid consultations and acknowledge or dispute reported transfers. Administrators alone report transfers, enter provider evidence and close hospital listings. No direct client grants on the new tables or RPC.

## Care planning and operations update

Only the patient view of their own case receives the new care preview. Inbox columns reuse the viewer query. Admin and capacity summaries inherit the existing route permissions. Local demonstration controls never impersonate a live account.

## Coordination release

Hospital owners can move their own procedures. Case owners select partner requests and control passport sharing. Current partner owners approve or decline. Any active signed-in link holder receives a limited passport view. Only admins manage locations or access aggregate financial reports. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

Patients own estimates and alerts. Transport partners edit current dispatch stops, assigned drivers read them, and admins record commission snapshots. Browser database roles cannot invoke the RPCs directly.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

Patients own travel records and assistant preferences. Provider owners manage their own quote preset and update discharge tasks for active affiliated hospitals with a verified accepted case. Patients acknowledge only their own cases. Administrator reporting is aggregate only.

## Workspace follow-up

Owners manage their other sessions. Patients attest to their own completed orders. Hospital layout edits require facility access. Commission adjustments require an active admin. See [deployment and role checks](FOLLOWTHROUGH.md).
