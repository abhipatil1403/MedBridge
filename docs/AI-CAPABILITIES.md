# MedBridge AI capabilities

## Driver boundary

Driver accounts use /driver directly. The AI actor guard excludes this role. No assistant command may dispatch a driver or verify a pickup code.

Source-verified summary of the role-aware conversational assistant (`src/lib/ai-engine.ts`, `src/lib/assistant-navigation.ts`, `src/app/api/ai/orchestrate/route.ts`, `src/components/ai-action-cards.tsx`). The seven background autonomous agents in `agent-ops/` are separate and documented in [VERIFY-SEVEN-AGENTS-LIVE.md](VERIFY-SEVEN-AGENTS-LIVE.md).

## Safety & authorisation model

- Every `/api/ai/*` request requires a real Supabase session and active profile (`getAiActor`). Demo cookies are rejected.
- Session and case ownership are verified on every turn. Cross-role links and cards are stripped server-side via `visibleCards(actor.role, cards)`.
- Emergency, clinical/diagnosis, and explicit human-help messages trigger `escalationBoundary()` (for patients, saves a real `mb_ai_handoff` record; for staff, directs to their clinical workspace).
- AI never diagnoses, prescribes, fabricates prices/credentials/availability, accepts quotes, or moves money. Consequential actions render confirmation forms (`operation_form`, `task_form`, `desk_action`, `patient_action`) that submit through existing authorised APIs.

## Registered tools (`aiTools`)

| Tool | Allowed roles | Behaviour |
|---|---|---|
| `search_hospitals` | All signed-in roles | Searches published hospital listings, linked specialists, and permitted package estimates |
| `search_specialists` | All signed-in roles | Searches published specialist profiles |
| `compare_costs` | All signed-in roles | Returns illustrative planning benchmarks converted with live/fallback FX rates |
| `search_treatments` | All signed-in roles | Searches published treatment information |
| `list_my_cases` | `patient` | Lists only the authenticated patient's cases |
| `review_my_case` | `patient` | Reads only the selected owned case and released quotes |
| `create_care_case` | `patient` | Creates an owned care inquiry on explicit request |
| `escalate_to_human_coordinator` | `patient` | Saves a real coordinator handoff |
| `list_my_appointments` | Consultation roles | Lists authenticated account's appointments |
| `consultation_info` | All signed-in roles | Explains video consultation workflow and reminders |
| `navigate` | All signed-in roles | Opens only `allowedDestination(role, href)` routes |

## Direct action forms & operational queries

- **Operation confirmation forms** (`operation_form` → `/api/operations`):
  - `local_partner`: `"register vehicle"`, `"add vehicle"`, `"register my vehicle"`
  - `doctor`: `"write condition guide"`, `"submit condition guide"`, `"create condition guide"`, `"assign rehabilitation programme"`, `"create rehabilitation programme"`, `"assign rehab programme"` (auto-binds when exactly 1 completed visit exists)
  - `patient`: `"record daily assessment"`, `"log daily assessment"`, `"record rehab assessment"` (auto-binds when exactly 1 active programme exists)
  - `provider_owner`: `"allocate bed"`, `"assign bed"`, `"allocate hospital bed"` (links to `/workspace/care-services` to choose admission)
  - `admin`: `"reconcile settlement"`, `"match settlement"`, `"reconcile payment"` (links to `/workspace/care-services` to choose settlement)
- **Read-only care operations summary**: phrases such as `"care operations summary"`, `"rehabilitation progress"`, `"bed allocations"`, `"my vehicles"`, `"pending guides"`, `"pickup code"` return strictly role-scoped counts from `mb_work` / `mb_pickup` (excluding self-authored pending guides for doctors).
- **Task inbox request forms** (`task_form` → `/api/tasks`): 14 assignment-derived request types plus `"pending tasks"` / `"task inbox"` / `"open requests"` count.
- **Service desk forms** (`desk_action` → `/api/desk`): patient `visa` / `claim` tracking on selected case; partner `branch` creation.
- **Safe navigation aliases**: `"operations"` / `"care services"` → `/workspace/care-services`, `"inbox"` → `/workspace/inbox`, `"desk"` → `/workspace/desk`, `"journey"` → `/workspace/journey` (restricted `/workspace/operations` route remains untouched).
- **Patient planning actions** (`src/lib/patient-assistant.ts`): preferences, 15-day itineraries, saved plans, reminders, airport pickup orders, reschedule proposals, missing document hints, shortlist comparison, action history.

## Limitations

- Ambiguous selections (e.g., multiple eligible admissions, settlements, visits, or programmes) route to the workspace screen rather than guessing an entity ID in chat.
- Free-form multilingual command parsing beyond English patterns relies on the Groq LLM tool-calling fallback.
- Browser speech-to-text / read-aloud depend on browser support.

## Family access and operations extensions

Operation cards request current eligible records for assessments, programmes, beds and reconciliation. The browser loads options only when opened. Existing write handlers still require confirmation. Five localised action labels are matched exactly after normalisation. Separate up to four valid same-role actions with a semicolon or the English word then. Unknown or mixed-role chains do not execute. These are separate confirmations with no automatic dependent actions.

## Care planning and operations update

Multiline requests can become a temporary deduplicated queue. Each step requires a separate user click and uses the existing authenticated orchestrator. An answer removes the question from the queue. It does not prove a booking or payment succeeded.

## Coordination release

The saved plan replaces the temporary queue. A step requires prior dependencies to be confirmed. Answered and completed are distinct states. A retry requires user action and a new attempt. Conversation ownership, role and revision are checked before saving. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

The patient next-step control prepares a prompt from existing check-ins, escalations and case context. It neither sends nor commits a change.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

Patients can explicitly insert their saved preference fields in the composer before sending. Travel change previews and request submission remain separate manual steps.

## Workspace follow-up

Reopen plans across recent conversations scoped to the signed-in account and current role. Existing approval gates remain. See [deployment and role checks](FOLLOWTHROUGH.md).
